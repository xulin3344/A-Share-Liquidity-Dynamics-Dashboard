import type { ApiResponse } from '../types';

/**
 * 统一成功响应格式
 */
export const success = <T>(data: T, message: string = 'Success'): ApiResponse<T> => ({
  code: 200,
  message,
  data,
  timestamp: new Date().toISOString(),
});

/**
 * 统一错误响应格式
 */
export const error = (message: string, code: number = 500): ApiResponse<null> => ({
  code,
  message,
  data: null,
  timestamp: new Date().toISOString(),
});
