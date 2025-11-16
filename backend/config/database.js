const fs = require('fs').promises;
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');

/**
 * Database abstraction layer for JSON file operations
 * This can be easily swapped to MongoDB/PostgreSQL later
 */
class Database {
  constructor() {
    this.dataDir = DATA_DIR;
  }

  /**
   * Ensure data directory exists
   */
  async ensureDataDir() {
    try {
      await fs.access(this.dataDir);
    } catch {
      await fs.mkdir(this.dataDir, { recursive: true });
    }
  }

  /**
   * Get file path for a collection
   */
  getFilePath(collection) {
    return path.join(this.dataDir, `${collection}.json`);
  }

  /**
   * Read data from a collection
   */
  async read(collection) {
    try {
      await this.ensureDataDir();
      const filePath = this.getFilePath(collection);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, return empty array
        return [];
      }
      throw error;
    }
  }

  /**
   * Write data to a collection
   */
  async write(collection, data) {
    try {
      await this.ensureDataDir();
      const filePath = this.getFilePath(collection);
      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error(`Error writing to ${collection}:`, error);
      throw error;
    }
  }

  /**
   * Find one document by field
   */
  async findOne(collection, field, value) {
    const data = await this.read(collection);
    return data.find(item => item[field] === value);
  }

  /**
   * Find all documents matching criteria
   */
  async find(collection, criteria = {}) {
    const data = await this.read(collection);
    
    if (Object.keys(criteria).length === 0) {
      return data;
    }

    return data.filter(item => {
      return Object.keys(criteria).every(key => item[key] === criteria[key]);
    });
  }

  /**
   * Insert a new document
   */
  async insert(collection, document) {
    const data = await this.read(collection);
    data.push(document);
    await this.write(collection, data);
    return document;
  }

  /**
   * Update a document by field
   */
  async update(collection, field, value, updates) {
    const data = await this.read(collection);
    const index = data.findIndex(item => item[field] === value);
    
    if (index === -1) {
      throw new Error(`Document not found in ${collection}`);
    }

    data[index] = { ...data[index], ...updates };
    await this.write(collection, data);
    return data[index];
  }

  /**
   * Delete a document by field
   */
  async delete(collection, field, value) {
    const data = await this.read(collection);
    const filteredData = data.filter(item => item[field] !== value);
    
    if (filteredData.length === data.length) {
      throw new Error(`Document not found in ${collection}`);
    }

    await this.write(collection, filteredData);
    return true;
  }

  /**
   * Append to logs (special case for audit trail)
   */
  async appendLog(logEntry) {
    const logs = await this.read('logs');
    logs.push({
      ...logEntry,
      timestamp: new Date().toISOString(),
      id: `LOG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    });
    await this.write('logs', logs);
    return true;
  }

  /**
   * Get logs with optional filters
   */
  async getLogs(filters = {}) {
    const logs = await this.read('logs');
    
    let filtered = logs;

    if (filters.actor) {
      filtered = filtered.filter(log => log.actor === filters.actor);
    }

    if (filters.action) {
      filtered = filtered.filter(log => log.action === filters.action);
    }

    if (filters.startDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) >= new Date(filters.startDate));
    }

    if (filters.endDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) <= new Date(filters.endDate));
    }

    // Sort by timestamp descending (newest first)
    return filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }
}

module.exports = new Database();
