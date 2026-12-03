#!/bin/sh
# ---------------------------------------------------------------
# Copyright (c) Hassan Habib All rights reserved.
# Licensed under the The Standard Software License (TSSL)
# ---------------------------------------------------------------
# The key and model arrive in the environment only; the document that holds them is written
# inside the container at start and never leaves it.
set -eu
: "${PEERLLM_API_KEY:?Set PEERLLM_API_KEY}"
: "${PEERLLM_MODEL:=LLooMA2.0}"
: "${AGENT:?Set AGENT to scout, ranger or warden}"
mkdir -p /app/run
cp -r /app/fleet/Knowledge /app/run/Knowledge
sed -e "s|\${PEERLLM_API_KEY}|${PEERLLM_API_KEY}|" -e "s|\${PEERLLM_MODEL}|${PEERLLM_MODEL}|"     "/app/fleet/agents/${AGENT}.json" > /app/run/agent.json
cd /app/run
exec dotnet /app/host/Standard.Agents.Host.dll --urls http://0.0.0.0:8080 --Agent:Config=/app/run/agent.json
