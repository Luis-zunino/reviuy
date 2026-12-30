export type UseCaseHandler<TInput, TOutput> = (input: TInput) => Promise<TOutput>;
