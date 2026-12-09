/**
 * Standardized API response wrapper matching { success, data, message, meta }.
 */
export class ApiResponse {
  /**
   * @param {boolean} success
   * @param {*} data
   * @param {string} [message='Success']
   * @param {object|null} [meta=null]
   */
  constructor(success, data, message = 'Success', meta = null) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.meta = meta;
  }

  /**
   * Send a standardized JSON response.
   * @param {import('express').Response} res
   * @param {number} statusCode
   * @param {*} data
   * @param {string} [message='Success']
   * @param {object|null} [meta=null]
   */
  static send(res, statusCode, data, message = 'Success', meta = null) {
    return res.status(statusCode).json(new ApiResponse(true, data, message, meta));
  }
}
