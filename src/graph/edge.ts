export class Edge {
  private readonly _directed: boolean;
  private readonly _metadata: Record<string, string>;

  constructor(directed = false, metadata: Record<string, string> = {}) {
    this._directed = directed;
    this._metadata = metadata;
  }

  get directed(): boolean {
    return this._directed;
  }
  get metadata(): Readonly<Record<string, string>> {
    return this._metadata;
  }
}
