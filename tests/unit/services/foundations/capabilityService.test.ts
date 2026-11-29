// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { ISchemaBroker } from "../../../../src/brokers/schemas/schemaBroker";
import type { CapabilityPlacement } from "../../../../src/models/capabilities/capability";
import type { JsonSchema } from "../../../../src/models/schemas/jsonSchema";
import { CapabilityService } from "../../../../src/services/foundations/capabilities/capabilityService";

const randomPlacements = (): CapabilityPlacement[] => [
    { key: "skills", title: "Skills", nature: "Data", region: "Retrieval" },
    { key: "brain", title: "Brain", nature: "Decision", region: "Inference" }
];

const randomSchema = (keys: string[]): JsonSchema => ({
    type: "object",
    properties: Object.fromEntries(keys.map(key => [key, {
        description: `The ${key}.`,
        anyOf: [{ type: "string" }],
        examples: [`${key}-example`]
    }]))
});

const createSchemaBroker = (schema: JsonSchema): ISchemaBroker => ({
    selectAgentDocumentSchema: vi.fn(() => schema)
});

describe("CapabilityService", () => {
    it("ShouldRetrieveAllCapabilities", () => {
        // given
        const placements = randomPlacements();
        const schema = randomSchema(["brain", "skills"]);
        const schemaBroker = createSchemaBroker(schema);
        const service = new CapabilityService(schemaBroker, placements);

        const expectedCapabilities = placements.map(placement => ({
            ...placement,
            description: `The ${placement.key}.`,
            schema: schema.properties![placement.key],
            example: `${placement.key}-example`
        }));

        // when
        const actualCapabilities = service.retrieveAllCapabilities();

        // then
        expect(actualCapabilities).toEqual(expectedCapabilities);
        expect(schemaBroker.selectAgentDocumentSchema).toHaveBeenCalledTimes(1);
    });
});
