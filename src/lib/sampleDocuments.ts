import type { SummaryFocus } from '../types/summary';

export interface SampleDocument {
  id: string;
  label: string;
  title: string;
  focus: SummaryFocus;
  content: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'arch-rfc',
    label: 'Engineering RFC',
    title: 'RFC-042: Multi-Region Event Ledger Migration',
    focus: 'technical',
    content: `RFC-042: Multi-Region Event Ledger Migration
Author: Platform Core Infrastructure Team
Target Rollout: Q3 2026 (Phase 1 July 14, Phase 2 August 18)
Status: Proposed for Architecture Review

1. Context and Problem Statement
Our primary billing and audit event ledger currently runs on a single-region PostgreSQL cluster in us-east-1 with synchronous read replicas in us-east-2. Over the past 12 months, event write throughput grew from 4,200 writes/sec to 11,800 writes/sec during peak invoicing windows (first 48 hours of each month). During the February 2026 us-east-1 availability zone degradation, p99 write latency spiked from 14ms to 1,920ms for 37 minutes, causing 1,420 webhook delivery timeouts and delaying settlement exports by 4.5 hours.

2. Proposed Architecture
We propose migrating the append-only event ledger to an active-active multi-region topology spanning us-east-1, eu-central-1, and ap-southeast-1 using partitioned Kafka topics backed by regional PostgreSQL shards with deterministic UUIDv7 ordering keys.
- Regional write affinity: EU customer tenants write locally to eu-central-1, reducing EU-originating write latency from 118ms to under 19ms.
- Idempotency guarantees: Every producer must attach a 128-bit idempotency key with a 72-hour deduplication window stored in regional Redis clusters.
- Cross-region replication: Asynchronous CDC streams replicate committed ledger slices across regions within an RPO target of <= 2 seconds and an RTO target of <= 45 seconds.

3. Critical Constraints and Risks
- Clock skew sensitivity: UUIDv7 relies on synchronized physical clocks; NTP drift exceeding 50ms on producer nodes can reorder non-dependent events within the same tenant partition. Producers must use AWS Time Sync Service (PTP hardware clock) rather than public NTP pools.
- Schema lock-in: Altering event envelope fields after Phase 1 requires backward-compatible Avro schema evolution; breaking field removals are strictly prohibited for 18 months due to downstream compliance consumers.
- Cost impact: Running active-active Kafka clusters and cross-region egress increases monthly infrastructure spend by an estimated $18,400/month (+24% over current $76,500/month baseline). Finance sign-off is pending before Phase 2 provisioning.

4. Rollout Plan & Action Items
- Security & Compliance: Legal must verify EU-to-US metadata replication complies with GDPR Article 46 Standard Contractual Clauses before June 20, 2026.
- Load Testing: Run 3x peak shadow traffic replay (35,000 writes/sec) in staging by June 30, 2026.
- Dual-Write Cutover: Enable shadow dual-writes on July 14, 2026 for 14 days with automated parity diffing; zero-mismatch streak of 7 consecutive days required before disabling legacy single-region writer on August 18, 2026.`,
  },
  {
    id: 'policy-brief',
    label: 'Policy & Compliance Brief',
    title: '2026 Municipal Microgrid Procurement Policy Draft',
    focus: 'legal',
    content: `MUNICIPAL ENERGY AUTHORITY — PROCUREMENT POLICY DRAFT 2026-B
Effective Date: October 1, 2026
Review Period: Public comment closes July 31, 2026

Section 1: Purpose & Scope
This policy governs all municipal battery energy storage systems (BESS) and solar microgrid contracts exceeding $250,000 awarded by the City Facilities Division. It establishes mandatory safety, domestic content, cybersecurity, and uptime SLA requirements for contractors and third-party operators.

Section 2: Technical & Safety Mandates
2.1 Thermal Runaway Containment: All lithium-ion installations exceeding 500 kWh must comply with UL 9540A 2025 Edition and maintain a minimum 15-foot setback from occupied municipal buildings unless equipped with certified fire-rated blast partitions.
2.2 Chemistry Preference: Lithium iron phosphate (LFP) chemistry is strongly preferred for indoor or rooftop installations; nickel manganese cobalt (NMC) systems require an explicit Fire Marshal variance and dedicated gas-detection exhaust systems.
2.3 Uptime SLA: Contractors must guarantee 98.5% annual availability measured at the point of common coupling. Failure to meet 98.5% triggers a 2.5% monthly service credit per 0.5% shortfall, capped at 15% of annual O&M fees.

Section 3: Cybersecurity & Data Sovereignty
All telemetry, SCADA controllers, and inverter firmware updates must be hosted on SOC 2 Type II certified infrastructure located within the United States. Remote administrative access requires hardware-backed MFA and zero standing privileges. Note: Legacy cellular modems lacking TLS 1.3 support must be decommissioned no later than March 31, 2027.

Section 4: Exceptions & Open Questions
- Exception Clause: Emergency backup generators deployed for fewer than 90 days following a declared disaster are exempt from competitive bidding under Section 4.2, though post-deployment cost audits remain mandatory within 45 days.
- Open Question 1: Whether community-owned solar co-ops under 1 MW qualify for reduced performance bond requirements (currently 100% of contract value).
- Open Question 2: How interconnection delays caused by the regional utility affect contractor liquidated damages ($1,200/day after milestone deadline).`,
  },
];
