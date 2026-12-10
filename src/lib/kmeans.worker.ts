import { kmeansLab, type Cluster } from './kmeans';

export interface ClusterRequest {
    id: number;
    pixels: Float32Array;
    k: number;
}

export interface ClusterResponse {
    id: number;
    clusters: Cluster[];
}

self.onmessage = (event: MessageEvent<ClusterRequest>) => {
    const { id, pixels, k } = event.data;
    const response: ClusterResponse = { id, clusters: kmeansLab(pixels, k) };
    (self as unknown as { postMessage: (message: ClusterResponse) => void }).postMessage(response);
};
