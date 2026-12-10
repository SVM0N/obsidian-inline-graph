export class Node {
  private readonly _id: string;
  private readonly _name: string;
  private readonly _color: string;
  private readonly _text: string;
  private readonly _metadata: Record<string, string>;

  constructor(
    id: string,
    name: string = id,
    color = "",
    text = "",
    metadata: Record<string, string> = {},
  ) {
    this._id = id;
    this._name = name;
    this._color = color;
    this._text = text;
    this._metadata = metadata;
  }

  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get color(): string {
    return this._color;
  }
  get text(): string {
    return this._text;
  }
  get metadata(): Readonly<Record<string, string>> {
    return this._metadata;
  }
}
