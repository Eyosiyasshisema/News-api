
export const sendResponse = (res: any, status: number, success: boolean, message: string, object: any = null, errors: string[] | null = null) => {
  return res.status(status).json({
    Success: success,
    Message: message,
    Object: object,
    Errors: errors
  });
};

export const sendPaginatedResponse = (
  res: any, 
  status: number, 
  message: string, 
  data: any[], 
  page: number, 
  size: number, 
  total: number
) => {
  return res.status(status).json({
    Success: true,
    Message: message,
    Object: data,
    PageNumber: page,
    PageSize: size,
    TotalSize: total,
    Errors: null
  });
};