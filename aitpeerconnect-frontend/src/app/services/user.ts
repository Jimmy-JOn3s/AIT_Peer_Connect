import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

interface SignupPayload {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  program_department?: string;
  academic_interests?: string;
}


@Injectable({
  providedIn: 'root',
})
export class UserService {
  // Keep apiUrl consistent with other services (see Auth)
  private apiUrl = '/api';

  constructor(private http: HttpClient) {}

  /**
   * Create a new user (signup).
   * The login component expects this to return an Observable so it can subscribe()
   */
  create(payload: SignupPayload): Observable<SignupPayload> {
    return this.http.post<SignupPayload>(`${this.apiUrl}/users/`, payload);
  }
}
