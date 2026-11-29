// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import { SchemaBroker, type ISchemaBroker } from "../../../../src/brokers/schemas/schemaBroker";
import type { CapabilityPlacement } from "../../../../src/models/capabilities/capability";
import type { JsonSchema } from "../../../../src/models/schemas/jsonSchema";
import {
    CapabilityDependencyException,
    CapabilityValidationException,
    FailedCapabilitySchemaException,
    InvalidCapabilityPlacementException
} from "../../../../src/models/capabilities/exceptions";
import { CapabilityService } from "../../../../src/services/foundations/capabilities/capabilityService";

const randomPlacements = (): CapabilityPlacement[] => [
    { key: "skills", title: "Skills", building: "Skills Depot", nature: "Data", ring: 1 },
    { key: "brain", title: "Brain", building: "Orchestration HQ", nature: "Identity", ring: 0 }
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
            { key: "retired", title: "Retired", building: "Old", nature: "Data", ring: 1 } as CapabilityPlacement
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

describe("CapabilityService exceptions", () => {
    it("ShouldThrowDependencyExceptionOnRetrieveAllIfSchemaFails", () => {
        // given
        const schemaError = new Error("The schema could not be read.");
        const schemaBroker: ISchemaBroker = {
            selectAgentDocumentSchema: vi.fn(() => { throw schemaError; })
        };

        const service = new CapabilityService(schemaBroker, randomPlacements());

        // when
        const retrieveAllAction = () => service.retrieveAllCapabilities();

        // then
        expect(retrieveAllAction).toThrow(CapabilityDependencyException);

        try {
            retrieveAllAction();
        } catch (error) {
            const actual = error as CapabilityDependencyException;
            expect(actual.innerException).toBeInstanceOf(FailedCapabilitySchemaException);
            expect((actual.innerException as FailedCapabilitySchemaException).innerException).toBe(schemaError);
        }
    });

    it("ShouldPlaceEveryKeyOfTheEmittedAgentDocument", () => {
        // given
        const service = new CapabilityService(new SchemaBroker());

        // when
        const retrieveAllAction = () => service.retrieveAllCapabilities();

        // then
        expect(retrieveAllAction).not.toThrow();
    });
});
