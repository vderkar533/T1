const axios = require('axios');
const https = require('https');
const env = require('../config/env');

const employeeCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchHonoEmployeeInfo(employeeId, customToken) {
  if (!employeeId || !String(employeeId).trim()) {
    return null;
  }
  const cleanId = String(employeeId).trim();
  const cached = employeeCache.get(cleanId);
  if (!customToken && cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }
  const url = `${env.hono.baseUrl}?employee_id=${encodeURIComponent(cleanId)}`;

  const apiToken = customToken || env.hono.token;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'compcode': env.hono.compcode
  };

  if (apiToken) {
    headers['token'] = apiToken;
  }

  try {
    const response = await axios.get(url, {
      timeout: 10000,
      proxy: false,
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      headers
    });

    const data = response.data;
    if (!data || data.status !== 'success' || !Array.isArray(data.employee_data) || data.employee_data.length === 0) {
      return null;
    }

    const emp = data.employee_data[0];

    const fullName = String(emp['Full Name'] || '').trim();
    const officeEmail = String(
      emp['OfficeEmailID'] || emp['OfficeEmailId'] || emp['Email Address'] || ''
    ).trim();
    const departmentName = String(emp['Department'] || '').trim();
    const result = {
      EmployeeID: emp.EmployeeId || emp.EmployeeID || cleanId,
      EmployeeName: fullName,
      Email: officeEmail,
      Mobile: String(emp['Mobile'] || emp['Work Phone'] || '').trim(),
      DepartmentName: departmentName,
      GradeCode: String(emp['Grade'] || emp['Band'] || '').trim(),
      GradeTitle: String(emp['Designation'] || emp['Position Title'] || '').trim(),
      IsActive: String(emp['ActiveStatus'] || '').toLowerCase() !== 'inactive'
    };
    if (!customToken) {
      employeeCache.set(cleanId, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return result;
  } catch (error) {
    console.error('HONO API Fetch Error:', error.message);
    throw error;
  }
}

async function enrichEmployees(employees) {
  return Promise.all(employees.map(async (employee) => {
    try {
      const honoEmployee = await fetchHonoEmployeeInfo(employee.EmployeeID);
      if (!honoEmployee) return employee;
      return {
        ...employee,
        EmployeeName: honoEmployee.EmployeeName || employee.EmployeeName,
        Email: honoEmployee.Email || employee.Email,
        Mobile: honoEmployee.Mobile || employee.Mobile,
        DepartmentName: honoEmployee.DepartmentName || employee.DepartmentName,
        GradeCode: honoEmployee.GradeCode || employee.GradeCode,
        GradeTitle: honoEmployee.GradeTitle || employee.GradeTitle
      };
    } catch (error) {
      // A temporary HONO failure must not make Employee Master unavailable.
      return employee;
    }
  }));
}

module.exports = { fetchHonoEmployeeInfo, enrichEmployees };
