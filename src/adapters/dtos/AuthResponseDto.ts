export interface AuthResponseDto {
  token: string;
  user: { id: string; username: string };
}
