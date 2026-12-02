// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { AgentHostBroker } from "../brokers/agentHosts/agentHostBroker";
import { FileBroker } from "../brokers/files/fileBroker";
import { ProfileBroker } from "../brokers/profiles/profileBroker";
import { SchemaBroker } from "../brokers/schemas/schemaBroker";
import { YamlBroker } from "../brokers/serializations/yamlBroker";
import { StorageBroker } from "../brokers/storages/storageBroker";
import { ValidationBroker } from "../brokers/validations/validationBroker";
import { CapabilityService } from "../services/foundations/capabilities/capabilityService";
import { CodeService } from "../services/foundations/codes/codeService";
import { DocumentSerializationService } from "../services/foundations/documentSerializations/documentSerializationService";
import { DocumentValidationService } from "../services/foundations/documentValidations/documentValidationService";
import { DraftService } from "../services/foundations/drafts/draftService";
import { RunService } from "../services/foundations/runs/runService";
import { SourceService } from "../services/foundations/sources/sourceService";
import { LayoutService } from "../services/foundations/layouts/layoutService";
import { ReadinessService } from "../services/foundations/readiness/readinessService";
import { StudioCoordinationService } from "../services/coordinations/studios/studioCoordinationService";
import { AssessmentOrchestrationService } from "../services/orchestrations/assessments/assessmentOrchestrationService";
import { DocumentExchangeOrchestrationService } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";
import { MapOrchestrationService } from "../services/orchestrations/maps/mapOrchestrationService";

// Composition, and nothing else: the views reach the studio only through this client.
export function createStudioClient() {
    const schemaBroker = new SchemaBroker();
    const capabilityService = new CapabilityService(schemaBroker);

    const studio = new StudioCoordinationService(
        new MapOrchestrationService(capabilityService, new LayoutService(), new SourceService()),
        new AssessmentOrchestrationService(
            capabilityService,
            new DocumentValidationService(new ValidationBroker()),
            new ReadinessService(new ProfileBroker())));

    const exchanges = new DocumentExchangeOrchestrationService(
        new DocumentSerializationService(new YamlBroker()),
        new CodeService(),
        new DraftService(new StorageBroker()));

    return { studio, exchanges, runs: new RunService(new AgentHostBroker()), files: new FileBroker(), schema: schemaBroker.selectAgentDocumentSchema() };
}

export type StudioClient = ReturnType<typeof createStudioClient>;
