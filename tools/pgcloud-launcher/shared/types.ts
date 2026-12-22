// Types shared by the backend (server/) and the web UI (web/).

export type NodeType = 'postgres' | 'pgpool' | 'pgbouncer';

export type SshAuth = 'password' | 'key';

/** SSH access as returned by the API: secrets are never sent back, only whether they are set. */
export interface SshView {
  host: string;
  port: number;
  user: string;
  auth: SshAuth;
  sudo: boolean;
  hasPassword: boolean;
  hasPrivateKey: boolean;
}

/** SSH access as sent by the UI. Empty/omitted secrets keep the stored value. */
export interface SshInput {
  host: string;
  port: number;
  user: string;
  auth: SshAuth;
  sudo: boolean;
  password?: string;
  privateKey?: string;
  passphrase?: string;
}

export interface PostgresConfig {
  port: number;
  synchronous: boolean;
  maxConnections: number;
  sharedBuffers: string;
  workMem: string;
  effectiveCacheSize: string;
  maintenanceWorkMem: string;
  weight: number;
  promoteMinDelay: number;
  /** Backup node: streams from the primary but serves no traffic (no Pgpool-II / PgBouncer link). */
  backup?: boolean;
  /** Backup: replace a PostgreSQL node that is down (keeps the number of replicas). */
  backupReplace?: boolean;
  /** Backup: become the primary when every other PostgreSQL node is down. */
  backupLastResort?: boolean;
  /** Backup: higher is used first when several backups can act. */
  backupPriority?: number;
  /** Backup: seconds a node must stay down before the backup acts. */
  backupGraceSec?: number;
  /**
   * Backup: once the cluster has recovered (the node it replaced is back and stable), hand the work back
   * and become a backup again. Off = the first time it acts, it becomes a normal (system) node for good.
   */
  backupReturn?: boolean;
  /** Set by the launcher while a backup stands in for a failed node: the role it is serving as. */
  backupServing?: 'replica' | 'primary';
  /** Set by the launcher while a backup stands in: id of the node it replaces. */
  backupFor?: string;
  /** Set by the launcher when a backup became a system node for good (ISO date); cleared when the notice is dismissed. */
  promotedFromBackup?: string;
  /** Created by fast-swap (emergency copy of the freshest data). */
  fastSwap?: boolean;
}

export interface PgpoolConfig {
  port: number;
  pcpPort: number;
  balance: boolean;
  numInitChildren: number;
  maxPool: number;
  wdPort: number;
  heartbeatPort: number;
  heartbeatDevice: string;
  healthCheckPeriod: number;
  recoverReplica: boolean;
}

export interface PgbouncerConfig {
  port: number;
  poolMode: 'session' | 'transaction' | 'statement';
  maxClientConn: number;
  defaultPoolSize: number;
}

export type NodeConfig = PostgresConfig | PgpoolConfig | PgbouncerConfig;

export interface ClusterNode {
  id: string;
  type: NodeType;
  name: string;
  /** Address other nodes (and the launcher) use to reach this node. Defaults to the SSH host. */
  address: string;
  x: number;
  y: number;
  ssh: SshView;
  config: Record<string, unknown>;
  deployedAt: string | null;
}

export interface ClusterEdge {
  id: string;
  /** The node that connects to / depends on `target` (replica -> primary, pgpool -> postgres, pgbouncer -> backend). */
  source: string;
  target: string;
}

/** build: build on each server from the PgCloud sources bundled in the launcher (default). */
export type ImageSource = 'build' | 'hub' | 'local' | 'tarball';
export type RuntimeChoice = 'auto' | 'docker' | 'podman';

/** Variants of the PgCloud PostgreSQL image (pgcloud-db). The same for every PostgreSQL node of the cluster. */
export type PostgresVariant = 'postgres' | 'postgis' | 'pgvector';

export const POSTGRES_VARIANTS: Record<
  PostgresVariant,
  { label: string; tagSuffix: string; dockerfile: string; description: string; extension?: string }
> = {
  postgres: {
    label: 'PostgreSQL',
    tagSuffix: '',
    dockerfile: 'docker/db/Dockerfile',
    description: 'PostgreSQL 18 with its standard extensions.',
  },
  postgis: {
    label: 'PostGIS',
    tagSuffix: '-postgis',
    dockerfile: 'docker/db/Dockerfile.postgis',
    description: 'PostgreSQL 18 + PostGIS 3. The extension is created in the cluster database and in template1.',
    extension: 'postgis',
  },
  pgvector: {
    label: 'pgvector',
    tagSuffix: '-pgvector',
    dockerfile: 'docker/db/Dockerfile.pgvector',
    description: 'PostgreSQL 18 + pgvector (vector type, similarity search). The extension "vector" is created in the cluster database and in template1.',
    extension: 'vector',
  },
};

export interface SettingsView {
  cluster: {
    database: string;
    user: string;
    replicaUser: string;
    pcpUser: string;
    allowedCidrs: string;
    hasPassword: boolean;
    hasReplicaPassword: boolean;
    hasPcpPassword: boolean;
  };
  images: {
    source: ImageSource;
    registry: string;
    tag: string;
    names: Record<NodeType, string>;
    tarballs: string[];
    /** Variant of the PostgreSQL image: adds its suffix to the tag (pgcloud-db:1.3.0-postgis). */
    postgresVariant: PostgresVariant;
  };
  runtime: RuntimeChoice;
  remoteDir: string;
  monitorIntervalSec: number;
  /** An old primary that starts while another node is primary: rejoin it as a replica, or wait for the operator. */
  oldPrimary: OldPrimaryPolicy;
  /** Repair safe problems by itself: rejoin old primaries (when oldPrimary = rejoin) and re-attach healthy nodes in Pgpool-II. */
  autoHeal: boolean;
}

export type OldPrimaryPolicy = 'rejoin' | 'wait';

export interface SettingsInput {
  cluster?: Partial<SettingsView['cluster']> & { password?: string; replicaPassword?: string; pcpPassword?: string };
  images?: Partial<SettingsView['images']>;
  runtime?: RuntimeChoice;
  remoteDir?: string;
  monitorIntervalSec?: number;
  oldPrimary?: OldPrimaryPolicy;
  autoHeal?: boolean;
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  nodeId?: string;
  message: string;
  /** 'roles' = the live roles differ from the topology (a failover happened). */
  code?: string;
}

export interface PlanStep {
  nodeId: string;
  name: string;
  type: NodeType;
  role: string;
  host: string;
}

export interface Validation {
  ok: boolean;
  issues: ValidationIssue[];
  plan: PlanStep[];
  roles: Record<string, string>;
}

export type NodeStatus = 'up' | 'degraded' | 'down' | 'unknown';

export interface NodeLive {
  status: NodeStatus;
  container: string | null;
  latencyMs: number | null;
  checkedAt: number;
  error?: string;
  role?: string;
  metrics: Record<string, number | null>;
  /** Type specific tables (replication, pool_nodes, pools...). */
  tables: Record<string, Array<Record<string, string | number | null>>>;
  history: Array<{ t: number; latency: number | null; connections: number | null; tps: number | null; lag: number | null }>;
}

export interface ClusterEvent {
  id: number;
  ts: string;
  nodeId: string | null;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface Deployment {
  id: string;
  action: string;
  target: string;
  status: 'running' | 'success' | 'failed';
  startedAt: string;
  finishedAt: string | null;
}

/** One way out of an outage, offered by the launcher when no entry point accepts connections. */
export interface AccessSolution {
  key: string;
  title: string;
  detail: string;
  /** 'auto' = the launcher already does it by itself; 'danger' = destructive */
  kind: 'action' | 'auto' | 'info' | 'danger';
  /** API call that applies it (POST); `ui` opens a dialog of the UI instead */
  action?: { path: string; body?: Record<string, unknown>; confirm?: string };
  ui?: 'fastswap' | 'rebuild';
}

export interface AccessReport {
  accessible: boolean;
  entries: Array<{ id: string; name: string; type: NodeType; status: NodeStatus; error?: string }>;
  causes: string[];
  solutions: AccessSolution[];
}

export interface Recording {
  id: string;
  name: string;
  status: 'recording' | 'collecting' | 'ready' | 'failed';
  startedAt: string;
  endedAt: string | null;
  entries: number;
  error?: string;
}

export interface AuditEntry {
  ts: string;
  source: 'event' | 'operation' | 'container' | 'failover' | 'launcher';
  node: string | null;
  level: 'info' | 'warn' | 'error';
  text: string;
}

export type WsMessage =
  | { type: 'live'; nodes: Record<string, NodeLive> }
  | { type: 'log'; deploymentId: string; line: string; level?: string }
  | { type: 'deployment'; deployment: Deployment }
  | { type: 'event'; event: ClusterEvent }
  | { type: 'topology' };

export const NODE_TYPES: NodeType[] = ['postgres', 'pgpool', 'pgbouncer'];

export const APP_VERSION = '1.2.0';

/** Image names used by the "build", "tar.gz" and "on hosts" sources. */
export const LOCAL_IMAGES = {
  names: { postgres: 'pgcloud/db', pgpool: 'pgcloud/pgpool', pgbouncer: 'pgcloud/pgbouncer' } as Record<NodeType, string>,
  tag: 'latest',
};

/** Official images on Docker Hub (published by .github/workflows/release-images.yml), default for the "registry" source. */
export const HUB_IMAGES = {
  registry: 'docker.io/zhenglinlei',
  names: { postgres: 'pgcloud-db', pgpool: 'pgcloud-pgpool', pgbouncer: 'pgcloud-pgbouncer' } as Record<NodeType, string>,
  tag: APP_VERSION,
};

export const DEFAULT_CONFIG: Record<NodeType, Record<string, unknown>> = {
  postgres: {
    port: 5432,
    synchronous: true,
    maxConnections: 1000,
    sharedBuffers: '256MB',
    workMem: '16MB',
    effectiveCacheSize: '512MB',
    maintenanceWorkMem: '64MB',
    weight: 1,
    promoteMinDelay: 0,
    backup: false,
    backupReplace: true,
    backupLastResort: true,
    backupPriority: 10,
    backupGraceSec: 60,
    backupReturn: true,
  } satisfies PostgresConfig,
  pgpool: {
    port: 5434,
    pcpPort: 9898,
    balance: true,
    numInitChildren: 64,
    maxPool: 4,
    wdPort: 9000,
    heartbeatPort: 9694,
    heartbeatDevice: '',
    healthCheckPeriod: 10,
    recoverReplica: true,
  } satisfies PgpoolConfig,
  pgbouncer: {
    port: 6432,
    poolMode: 'transaction',
    maxClientConn: 2000,
    defaultPoolSize: 100,
  } satisfies PgbouncerConfig,
};

/** Container names are fixed per node type: pgpool's failover commands address the db container by name. */
export const CONTAINER_NAME: Record<NodeType, string> = {
  postgres: 'pgcloud_db',
  pgpool: 'pgcloud_pool',
  pgbouncer: 'pgcloud_bouncer',
};
