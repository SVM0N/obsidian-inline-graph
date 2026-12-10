export class Node {
  constructor(
    public id: string,
    public name: string = id,
    public color = "",
    public text = "",
    public metadata: Record<string, string> = {},
  ) {}
}
