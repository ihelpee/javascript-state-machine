import {State} from "../../core.types";

export type Options = {
  name?: string;
  init?: boolean;
  orientation?: string;
};

export type DotConfig = {
  name?: string;
  rankdir?: string;
  states?: State[];
  // edges keep the raw transition shape: from/to plus arbitrary dot attributes
  transitions?: DotEdge[];
};

export type DotEdge = {
  from: State;
  to?: State | ((...args: any[]) => State | undefined);
  [key: string]: any;
};