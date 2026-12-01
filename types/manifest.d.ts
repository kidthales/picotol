/**
 * @kidthales/picotol artifact checksum manifest declarations
 *
 * Provides type definitions and default export matching dist/manifest.json.
 */

export type PicotolArtifactName =
  | 'picotol.core.css'
  | 'picotol.core.min.css'
  | 'picotol.css'
  | 'picotol.layer.css'
  | 'picotol.layer.min.css'
  | 'picotol.min.css';

export interface ArtifactRecord {
  sha256: string;
  size_bytes: number;
}

export interface ArtifactManifest {
  name: string;
  version: string;
  artifacts: Record<PicotolArtifactName, ArtifactRecord> & Record<string, ArtifactRecord>;
}

declare const manifest: ArtifactManifest;
export default manifest;
