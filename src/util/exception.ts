import {State} from "../core.types";

export default class Exception extends Error {
  public message: string;
  public transition?: string;
  public from?: State;
  public to?: State;
  public current?: State;

  constructor(message: string, transition?: string, from?: State, to?: State, current?: State) {
    super(message);
    this.name = 'Exception';
    Object.setPrototypeOf(this, Exception.prototype);
    this.message    = message;
    this.transition = transition;
    this.from       = from;
    this.to         = to;
    this.current    = current;
  }
}