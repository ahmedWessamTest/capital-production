import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '@core/conf/api.config';
import { Observable } from 'rxjs';

export interface addCorporateUnitForm {
  user_id: string;
  policy_id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
}
export interface EmpLoyeesData {
  id: number
  user_id: number
  category_id: number
  medical_insurance_id: number | string | null
  payment_method: string
  medical_insurance_number: string | null
  admin_medical_insurance_number: string | null
  name: string
  email: string
  phone: string
  birthdate: string | null
  gender: string | null
  company_id: number
  company_name: string
  company_employee_number: number
  company_employee_avg: string
  company_address: string
  request_type: string
  start_date: string
  duration: string | number | null
  end_date: string | null
  total_year_money: string | number | null
  total_month_money: string | number | null
  active_status: string
  created_at: string
  updated_at: string
}
export type corporateEndPoints = 'company-medical' | "company-jop" | "company-building";
@Injectable({
  providedIn: 'root'
})
export class CorporateDetailsService {
  private readonly _http = inject(HttpClient);
  private baseUrl = API_CONFIG.BASE_URL;
  submitCorporateUnit(companyPath: corporateEndPoints, policyData: addCorporateUnitForm): Observable<{ success?: boolean; [key: string]: unknown }> {
    return this._http.post<{ success?: boolean; [key: string]: unknown }>(`${this.baseUrl}${companyPath}/store`, policyData);
  }
  deleteCorporateUnit(companyPath: corporateEndPoints, policy_id: number): Observable<{ success?: boolean; [key: string]: unknown }> {
    return this._http.post<{ success?: boolean; [key: string]: unknown }>(`${this.baseUrl}${companyPath}/delete`, { policy_id });
  }
  getCorporateUnit(companyPath: corporateEndPoints, policy_id: string): Observable<{ empolyeepolicy: EmpLoyeesData[]; [key: string]: unknown }> {
    return this._http.post<{ empolyeepolicy: EmpLoyeesData[]; [key: string]: unknown }>(`${this.baseUrl}${companyPath}/empolyee-policy`, { policy_id });
  }
}
