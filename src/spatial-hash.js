/**
 * @file spatial-hash.js
 * @description Uniform-grid spatial hash for fast neighbor queries.
 * Uses ~O(n) cell-based lookups instead of O(n²) pairwise scans:
 * entities are grouped into square cells, and a circular query only visits
 * the cells that overlap the query's bounding box.
 */

/**
 * @class SpatialHash
 * @description Rebuilt every frame from scratch (clear + insert is cheaper
 * than incremental updates for objects that all move each frame).
 */
export class SpatialHash {
  /**
   * @constructor
   * @param {number} cellSize - Cell edge length in world units. Should be at
   *   least the largest interaction radius so queries touch ≤ 3×3 cells.
   */
  constructor(cellSize) {
    this.cellSize = cellSize;
    this.cells = new Map(); // "cx,cy" -> Entity[]
  }

  /** @private */
  key(cx, cy) {
    return cx + "," + cy;
  }

  /**
   * @method insert
   * @param {{x:number, y:number}} entity - Any object with x/y coordinates
   */
  insert(entity) {
    const cx = Math.floor(entity.x / this.cellSize);
    const cy = Math.floor(entity.y / this.cellSize);
    const k = this.key(cx, cy);
    let bucket = this.cells.get(k);
    if (!bucket) {
      bucket = [];
      this.cells.set(k, bucket);
    }
    bucket.push(entity);
  }

  /**
   * @method queryCircle
   * @param {number} x - Center x
   * @param {number} y - Center y
   * @param {number} radius - Query radius in world units
   * @returns {Array} Candidate entities whose cells overlap the circle's
   *   bounding box. Callers still do exact distance checks.
   */
  queryCircle(x, y, radius) {
    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCy = Math.floor((y - radius) / this.cellSize);
    const maxCy = Math.floor((y + radius) / this.cellSize);

    const result = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const bucket = this.cells.get(this.key(cx, cy));
        if (bucket) {
          for (const e of bucket) result.push(e);
        }
      }
    }
    return result;
  }
}
