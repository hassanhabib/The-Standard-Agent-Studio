// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { ISchemaBroker } from "../../../../src/brokers/schemas/schemaBroker";
import type { CapabilityPlacement } from "../../../../src/models/capabilities/capability";
import type { JsonSchema } from "../../../../src/models/schemas/jsonSchema";
import {
    CapabilityValidationException,
    InvalidCapabilityPlacementException
} from "../../../../src/models/capabilities/exceptions";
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

describe("CapabilityService validations", () => {
    it("ShouldThrowValidationExceptionOnRetrieveAllIfAnatomyAndDocumentDisagree", () => {
        // given
        const placements = [
            ...randomPlacements(),
            { key: "retired", title: "Retired", nature: "Data", region: "Retrieval" } as CapabilityPlacement
        ];

        const schema = randomSchema(["brain", "skills", "buget"]);
        const service = new CapabilityService(createSchemaBroker(schema), placements);

        const invalidCapabilityPlacementException = new InvalidCapabilityPlacementException();

        invalidCapabilityPlacementException.upsertDataList(
            "buget", "Key is in the agent document but has no place in the anatomy");

        invalidCapabilityPlacementException.upsertDataList(
            "retired", "Key has a place in the anatomy but is not in the agent document");

        const expectedCapabilityValidationException =
            new CapabilityValidationException(invalidCapabilityPlacementException);

        // when
        const retrieveAllAction = () => service.retrieveAllCapabilities();

        // then
        expect(retrieveAllAction).toThrow(CapabilityValidationException);

        try {
            retrieveAllAction();
        } catch (error) {
            const actual = error as CapabilityValidationException;
            expect(actual.message).toBe(expectedCapabilityValidationException.message);
            expect(actual.innerException).toBeInstanceOf(InvalidCapabilityPlacementException);
            expect((actual.innerException as InvalidCapabilityPlacementException).data)
                .toEqual(invalidCapabilityPlacementException.data);
        }
    });
});
