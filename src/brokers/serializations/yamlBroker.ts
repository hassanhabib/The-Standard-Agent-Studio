// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { parse, stringify } from "yaml";

export interface IYamlBroker {
    stringifyYaml(value: unknown): string;
    parseYaml(text: string): unknown;
}

export class YamlBroker implements IYamlBroker {
    public stringifyYaml(value: unknown): string {
        return stringify(value);
    }

    public parseYaml(text: string): unknown {
        return parse(text);
    }
}
