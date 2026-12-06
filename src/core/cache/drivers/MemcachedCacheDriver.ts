// src/core/cache/drivers/MemcachedCacheDriver.ts
import { CacheDriver } from "../CacheDriver.js";
import type Memcached from "memcached";

export class MemcachedCacheDriver extends CacheDriver {
  private client: Memcached | null = null;
  private clientPromise: Promise<Memcached> | null = null;
  private defaultTtl: number;

  /**
   * servers: string or array (e.g. "127.0.0.1:11211" or ["a:11211","b:11211"])
   */
  constructor(servers: string | string[] = "127.0.0.1:11211", defaultTtl = 60) {
    super();
    this.defaultTtl = defaultTtl;
    this.servers = servers;
  }

  private readonly servers: string | string[];

  private async getClient(): Promise<Memcached> {
    if (this.client) return this.client;
    if (!this.clientPromise) {
      this.clientPromise = import("memcached").then((loaded) => {
        const MemcachedConstructor = (
          (loaded as unknown as { default?: new (servers: string | string[]) => Memcached }).default ??
          (loaded as unknown as new (servers: string | string[]) => Memcached)
        );
        this.client = new MemcachedConstructor(this.servers);
        return this.client;
      });
    }
    return this.clientPromise;
  }

  async get<T = any>(key: string): Promise<T | null> {
    const client = await this.getClient();
    return new Promise((resolve) => {
      client.get(key, (err, data) => {
        if (err || typeof data === "undefined" || data === null) return resolve(null);
        try {
          resolve(JSON.parse(data) as T);
        } catch {
          // in case stored as raw
          resolve(data as T);
        }
      });
    });
  }

  async set<T = any>(key: string, value: T, ttl = this.defaultTtl): Promise<void> {
    const client = await this.getClient();
    return new Promise((resolve, reject) => {
      const payload = JSON.stringify(value);
      client.set(key, payload, ttl, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  async delete(key: string): Promise<void> {
    const client = await this.getClient();
    return new Promise((resolve) => {
      client.del(key, () => resolve());
    });
  }

  async clear(): Promise<void> {
    const client = await this.getClient();
    // Memcached has 'flush' command
    return new Promise((resolve, reject) => {
      client.flush((err) => (err ? reject(err) : resolve()));
    });
  }

  async close(): Promise<void> {
    const client = await this.getClient();
    client.end();
  }
}
