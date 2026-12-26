export interface DwellingLikeState {
  liked: boolean;
  likesCount: number;
}

export const DWELLING_LIKE_REPOSITORY_PORT = Symbol(
  'DWELLING_LIKE_REPOSITORY_PORT',
);

export interface DwellingLikeRepositoryPort {
  getLikeState(dwellingId: string, userId: string): Promise<DwellingLikeState>;
  toggleLike(dwellingId: string, userId: string): Promise<DwellingLikeState>;
}
