export interface ICommandService<TCommand, TResult = void> {
  execute(command: TCommand): Promise<TResult>;
}
