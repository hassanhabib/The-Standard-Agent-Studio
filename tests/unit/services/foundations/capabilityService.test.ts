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
    FailedCapabilitySchemaException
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

describe("CapabilityService frontier", () => {
    it.each([
        ["forecast", "Forecasts what the tools will cost before they run.", "Direction"],
        ["vectorIndex", "A knowledge index the agent recalls passages from.", "Data"],
        ["moderator", "A guardian that screens the request.", "Decision"],
        ["zeta", "Something nobody has described yet.", "Decision"]
    ] as const)("ShouldPlaceAKeyTheStudioDoesNotKnowOnTheFrontier %s", (key, description, expectedNature) => {
        // given
        const schema = randomSchema(["brain", "skills"]);
        schema.properties![key] = { description, anyOf: [{ type: "string" }], examples: ["x"] };
        const service = new CapabilityService(createSchemaBroker(schema), randomPlacements());

        // when
        const actual = service.retrieveAllCapabilities().find(capability => capability.key === key);

        // then
        expect(actual).toEqual({
            key,
            title: key.replace(/([A-Z])/g, " $1").replace(/^./, first => first.toUpperCase()),
            building: "Frontier Outpost",
            nature: expectedNature,
            ring: 3,
            inferred: true,
            description,
            schema: schema.properties![key],
            example: "x"
        });
    });

    it("ShouldLeaveOutAPlacementTheSchemaNoLongerHas", () => {
        // given
        const placements = [
            ...randomPlacements(),
            { key: "retired", title: "Retired", building: "Old", nature: "Data", ring: 1 } as CapabilityPlacement
        ];

        const service = new CapabilityService(createSchemaBroker(randomSchema(["brain", "skills"])), placements);

        // when
        const actualKeys = service.retrieveAllCapabilities().map(capability => capability.key);

        // then
        expect(actualKeys).toEqual(["skills", "brain"]);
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

    it("ShouldPlaceEveryKeyOfTheEmittedAgentDocumentByHand", () => {
        // given
        const service = new CapabilityService(new SchemaBroker());

        // when
        const inferred = service.retrieveAllCapabilities().filter(capability => capability.inferred);

        // then
        expect(inferred.map(capability => capability.key)).toEqual([]);
    });
});
