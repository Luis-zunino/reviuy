import { describe, expect, it, vi, beforeEach } from 'vitest';
import { SupabaseReviewImageRepository } from '../supabase-review-image.repository';
import { uploadImage, deleteImage, reserveUpload } from '@/lib/storage';

vi.mock('@/lib/storage', () => ({
  uploadImage: vi.fn(),
  deleteImage: vi.fn(),
  reserveUpload: vi.fn(),
}));

const createMockBuilder = (...dataSequence: any[]) => {
  const resolveSequence = dataSequence.map((data) => ({ data, error: null }));
  if (resolveSequence.length === 0) resolveSequence.push({ data: null, error: null });
  let callIndex = 0;

  const chainable: any = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    or: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    textSearch: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    csv: vi.fn().mockResolvedValue({ data: null, error: null }),
    then: (onfulfilled: any) =>
      Promise.resolve(resolveSequence[Math.min(callIndex++, resolveSequence.length - 1)]).then(
        onfulfilled
      ),
  };

  return chainable;
};

describe('SupabaseReviewImageRepository', () => {
  let repository: SupabaseReviewImageRepository;
  let mockBuilder: ReturnType<typeof createMockBuilder>;
  let mockSupabase: any;

  const baseFile = Buffer.from('test');

  beforeEach(() => {
    mockBuilder = createMockBuilder(null);
    mockSupabase = {
      from: vi.fn().mockReturnValue(mockBuilder),
      rpc: vi.fn().mockReturnValue(mockBuilder),
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null }),
      },
    };
    repository = new SupabaseReviewImageRepository(mockSupabase);

    vi.mocked(uploadImage).mockResolvedValue({
      url: 'https://r2.example.com/path/photo.jpg',
      path: 'reviews/N123/review-1/xxx.jpg',
    });
    vi.mocked(deleteImage).mockClear();
    vi.mocked(uploadImage).mockClear();
    vi.mocked(reserveUpload).mockReset().mockResolvedValue(undefined);
    vi.mocked(deleteImage).mockResolvedValue(undefined);
  });

  const createResultBuilder = (result: Record<string, unknown>) => {
    const builder = createMockBuilder(null);
    builder.then = (onfulfilled: any) =>
      Promise.resolve({ data: null, error: null, ...result }).then(onfulfilled);
    return builder;
  };

  describe('getUploadTarget', () => {
    const ownReview = { id: 'review-1', is_mine: true, address_osm_id: 'N123' };

    it.each([
      [2, 2],
      [null, 0],
    ])('returns the review address and next order (count %s)', async (count, order) => {
      mockSupabase.from
        .mockReturnValueOnce(createMockBuilder(ownReview))
        .mockReturnValueOnce(createResultBuilder({ count }));

      await expect(repository.getUploadTarget({ reviewId: 'review-1' })).resolves.toEqual({
        reviewId: 'review-1',
        osmId: 'N123',
        order,
      });
    });

    it('throws NOT_FOUND when review does not exist', async () => {
      mockSupabase.from.mockReturnValueOnce(createMockBuilder(null));

      await expect(repository.getUploadTarget({ reviewId: 'review-1' })).rejects.toThrow(
        'Reseña no encontrada'
      );
    });

    it('throws FORBIDDEN when the review belongs to another user', async () => {
      mockSupabase.from.mockReturnValueOnce(createMockBuilder({ ...ownReview, is_mine: false }));

      await expect(repository.getUploadTarget({ reviewId: 'review-1' })).rejects.toThrow(
        'No tenés permiso'
      );
    });

    it('throws VALIDATION_ERROR when image limit exceeded', async () => {
      mockSupabase.from
        .mockReturnValueOnce(createMockBuilder(ownReview))
        .mockReturnValueOnce(createResultBuilder({ count: 5 }));

      await expect(repository.getUploadTarget({ reviewId: 'review-1' })).rejects.toThrow(
        'límite máximo es 5'
      );
    });

    it('throws INTERNAL_ERROR on count query error', async () => {
      mockSupabase.from
        .mockReturnValueOnce(createMockBuilder(ownReview))
        .mockReturnValueOnce(createResultBuilder({ error: { message: 'Count error' } }));

      await expect(repository.getUploadTarget({ reviewId: 'review-1' })).rejects.toThrow(
        'Error al verificar el límite'
      );
    });
  });

  describe('upload', () => {
    const validInput = {
      reviewId: 'review-1',
      osmId: 'N123',
      order: 1,
      filename: 'photo.webp',
      file: baseFile,
      contentType: 'image/webp',
    };

    beforeEach(() => {
      mockSupabase.rpc.mockResolvedValue({ data: true, error: null });
    });

    it.each([
      [{ data: false, error: null }, 'Demasiadas imágenes'],
      [{ data: null, error: { message: 'x' } }, 'Error al verificar el límite'],
    ])('does not reserve or upload without quota (%j)', async (quota, message) => {
      mockSupabase.rpc.mockResolvedValue(quota);

      await expect(repository.upload(validInput)).rejects.toThrow(message);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('consume_review_image_upload_quota');
      expect(reserveUpload).not.toHaveBeenCalled();
      expect(uploadImage).not.toHaveBeenCalled();
    });

    it('stores the file under the review path and saves the row', async () => {
      const insertBuilder = createMockBuilder({ id: 'img-1' });
      mockSupabase.from.mockReturnValueOnce(insertBuilder);

      const result = await repository.upload(validInput);

      expect(result.data!.id).toBe('img-1');
      expect(uploadImage).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(/^reviews\/N123\/review-1\/[^/]+\.webp$/),
          contentType: 'image/webp',
        })
      );
      expect(insertBuilder.insert).toHaveBeenCalledWith(
        expect.objectContaining({ review_id: 'review-1', order: 1 })
      );
    });

    it('reserves the path before uploading, and does not upload without it', async () => {
      vi.mocked(reserveUpload).mockRejectedValueOnce(new Error('sin reserva'));
      await expect(repository.upload(validInput)).rejects.toThrow('sin reserva');
      expect(uploadImage).not.toHaveBeenCalled();

      mockSupabase.from.mockReturnValueOnce(createMockBuilder({ id: 'img-1' }));
      await repository.upload(validInput);
      const { path } = vi.mocked(uploadImage).mock.calls[0][0];
      expect(reserveUpload).toHaveBeenLastCalledWith(path);
    });

    it('keeps the file when saving the row fails: the row may exist and the reservation expires', async () => {
      mockSupabase.from.mockReturnValueOnce(
        createResultBuilder({ error: { message: 'Insert failed' } })
      );

      await expect(repository.upload(validInput)).rejects.toThrow('Error al guardar la imagen');
      expect(reserveUpload).toHaveBeenCalled();
      expect(deleteImage).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    const validInput = { imageId: 'img-1', reviewId: 'review-1' };

    it('deletes an image successfully', async () => {
      // DELETE ... RETURNING path → la fila borrada (RLS permitió al dueño)
      mockBuilder = createMockBuilder([{ path: 'reviews/path/img.jpg' }]);
      mockSupabase.from.mockReturnValue(mockBuilder);

      const result = await repository.delete(validInput);

      expect(result.success).toBe(true);
      expect(mockBuilder.delete).toHaveBeenCalled();
      expect(deleteImage).toHaveBeenCalledWith('reviews/path/img.jpg');
    });

    it('succeeds when R2 fails: the path stays queued in storage_deletions', async () => {
      mockSupabase.from.mockReturnValue(createMockBuilder([{ path: 'reviews/path/img.jpg' }]));
      vi.mocked(deleteImage).mockRejectedValue(new Error('R2 down'));

      await expect(repository.delete(validInput)).resolves.toMatchObject({ success: true });
    });

    it('throws NOT_FOUND when image does not exist', async () => {
      mockBuilder = createMockBuilder([]);
      mockSupabase.from.mockReturnValue(mockBuilder);

      await expect(repository.delete(validInput)).rejects.toThrow('Imagen no encontrada');
    });

    it('does not touch R2 when RLS filters the delete (image of another user)', async () => {
      // El DELETE filtrado por RLS no da error: devuelve 0 filas
      mockBuilder = createMockBuilder([]);
      mockSupabase.from.mockReturnValue(mockBuilder);

      await expect(repository.delete(validInput)).rejects.toThrow('Imagen no encontrada');
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('throws INTERNAL_ERROR on DB delete error', async () => {
      const errorBuilder = createMockBuilder(null);
      errorBuilder.then = (onfulfilled: any) =>
        Promise.resolve({ data: null, error: { message: 'Delete DB error' } }).then(onfulfilled);
      mockSupabase.from.mockReturnValue(errorBuilder);

      await expect(repository.delete(validInput)).rejects.toThrow('Error al eliminar el registro');
      expect(deleteImage).not.toHaveBeenCalled();
    });
  });

  describe('getByReviewId', () => {
    const mockImages = [
      { id: 'img-1', url: 'https://example.com/1.jpg', order: 0 },
      { id: 'img-2', url: 'https://example.com/2.jpg', order: 1 },
    ];

    it('returns images for a review', async () => {
      mockBuilder = createMockBuilder(mockImages);
      mockSupabase.from.mockReturnValue(mockBuilder);

      const result = await repository.getByReviewId({ reviewId: 'review-1' });

      expect(result).toEqual(mockImages);
    });

    it('returns empty array when data is null', async () => {
      mockBuilder = createMockBuilder(null);
      mockSupabase.from.mockReturnValue(mockBuilder);

      const result = await repository.getByReviewId({ reviewId: 'review-1' });

      expect(result).toEqual([]);
    });

    it('throws on DB error', async () => {
      const errorBuilder = createMockBuilder(null);
      errorBuilder.then = (onfulfilled: any) =>
        Promise.resolve({ data: null, error: { message: 'DB error' } }).then(onfulfilled);
      mockSupabase.from.mockReturnValue(errorBuilder);

      await expect(repository.getByReviewId({ reviewId: 'review-1' })).rejects.toThrow(
        'Error al obtener las imágenes'
      );
    });
  });
});
