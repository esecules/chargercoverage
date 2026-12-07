export async function fetchData(endpoint: string): Promise<unknown> {
    const response = await fetch(`/api${endpoint}`);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
}
