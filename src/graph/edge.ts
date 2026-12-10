export class Edge {
  private readonly _directed: boolean;
  private readonly _weight: number | null;
  private readonly _metadata: Record<string, string>;

  constructor(
    directed = false,
    metadata: Record<string, string> = {},
    weight: number | null = null,
  ) {
    this._directed = directed;
    this._metadata = metadata;
    this._weight = weight;
  }

  get directed(): boolean {
    return this._directed;
  }
  get weight(): number | null {
    return this._weight;
  }
  get metadata(): Readonly<Record<string, string>> {
    return this._metadata;
  }
}
