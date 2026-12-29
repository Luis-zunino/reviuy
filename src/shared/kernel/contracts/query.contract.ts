export type QueryHandler<TInput, TOutput> = (input: TInput) => Promise<TOutput>;

export type VoidQueryHandler<TOutput> = () => Promise<TOutput>;
