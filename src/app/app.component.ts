import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { trigger, transition, style, animate, state } from '@angular/animations';

interface MeasurementType {
  id: string;
  label: string;
  icon: string;
  description: string;
  units: string[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  template: `
    <div class="app-container">
      <div class="bg-mesh"></div>
      <div class="glass-overlay"></div>

      <!-- AUTH SCREEN -->
      @if (!isLoggedIn) {
        <div class="auth-layer" @fade>
          <div class="auth-card glass">
            <div class="logo-area">
              <div class="logo-icon">Q</div>
              <h1 class="logo-text">Quan<span>ment</span></h1>
            </div>
            
            <div class="tabs">
              <button [class.active]="authTab === 'login'" (click)="authTab = 'login'">Login</button>
              <button [class.active]="authTab === 'signup'" (click)="authTab = 'signup'">Sign Up</button>
            </div>

            <form (submit)="handleAuth($event)">
              @if (authTab === 'signup') {
                <div class="form-group">
                  <label>NAME</label>
                  <input type="text" [(ngModel)]="authData.name" name="name" placeholder="John Doe" required />
                </div>
              }
              <div class="form-group">
                <label>EMAIL</label>
                <input type="email" [(ngModel)]="authData.email" name="email" placeholder="admin@quanment.com" required />
              </div>
              <div class="form-group">
                <label>PASSWORD</label>
                <input type="password" [(ngModel)]="authData.password" name="password" placeholder="••••••••" required />
              </div>
              
              <button type="submit" class="btn btn-primary login-btn">
                {{ authTab === 'login' ? 'Sign In' : 'Create Account' }}
              </button>
            </form>

            <div class="social-login">
              <div class="divider"><span>OR</span></div>
              <button class="btn btn-outline google-btn" (click)="loginWithGoogle()">
                <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" alt="Google" />
                Sign in with Google
              </button>
            </div>

            @if (authError) {
              <div class="auth-error">{{ authError }}</div>
            }
          </div>
        </div>
      }

      <!-- MAIN APP -->
      @else {
        <header class="main-header">
          <div class="logo-area">
            <div class="logo-icon">Q</div>
            <h1 class="logo-text">Quan<span>ment</span></h1>
          </div>
          <div class="user-pill">
            <span class="user-name">{{ currentUser.name }}</span>
            <button class="logout-btn" (click)="logout()">Logout</button>
          </div>
        </header>

        <main class="content-grid">
          <nav class="sidebar">
            <div class="nav-title">MEASUREMENTS</div>
            @for (type of measurementTypes; track type.id) {
              <button class="nav-item" [class.active]="activeType.id === type.id" (click)="setActiveType(type)">
                <span class="nav-icon">{{ type.icon }}</span>
                <span class="nav-label">{{ type.label }}</span>
              </button>
            }
          </nav>

          <section class="measurement-card glass">
            <div class="card-header">
              <h2>{{ activeType.label }} Converter</h2>
              <p>{{ activeType.description }}</p>
            </div>

            <div class="converter-inputs">
              <div class="input-group">
                <label>{{ selectedOperation === 'convert' ? 'FROM' : 'QUANTITY 1' }}</label>
                <div class="input-wrapper">
                  <input type="number" [(ngModel)]="fromValue" (input)="performConversion('from')" placeholder="0.00" />
                  <select [(ngModel)]="fromUnit" (change)="performConversion('from')">
                    @for (unit of activeType.units; track unit) {
                      <option [value]="unit">{{ unit }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="switch-icon" (click)="swapUnits()" *ngIf="selectedOperation === 'convert'">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 16V4M7 4L3 8M7 4L11 8M17 8V20M17 20L13 16M17 20L21 16"/></svg>
              </div>
              <div class="switch-icon" style="opacity: 0.3; cursor: default;" *ngIf="selectedOperation !== 'convert'">
                <span style="font-size: 1.5rem; font-weight: bold;">{{ getSymbol(selectedOperation) }}</span>
              </div>

              <div class="input-group">
                <label>{{ selectedOperation === 'convert' ? 'TO' : 'QUANTITY 2' }}</label>
                <div class="input-wrapper">
                  <input type="number" [(ngModel)]="toValue" (input)="performConversion('to')" placeholder="0.00" />
                  <select [(ngModel)]="toUnit" (change)="performConversion('to')">
                    @for (unit of activeType.units; track unit) {
                      <option [value]="unit">{{ unit }}</option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <div class="actions">
              <button class="btn" [class.btn-primary]="selectedOperation === 'convert'" [class.btn-secondary]="selectedOperation !== 'convert'" (click)="setOperation('convert')">Convert</button>
              <button class="btn" [class.btn-primary]="selectedOperation === 'compare'" [class.btn-secondary]="selectedOperation !== 'compare'" (click)="setOperation('compare')">Compare</button>
              <button class="btn" [class.btn-primary]="selectedOperation === 'add'" [class.btn-secondary]="selectedOperation !== 'add'" (click)="setOperation('add')">Add</button>
              <button class="btn" [class.btn-primary]="selectedOperation === 'subtract'" [class.btn-secondary]="selectedOperation !== 'subtract'" (click)="setOperation('subtract')">Subtract</button>
              <button class="btn" [class.btn-primary]="selectedOperation === 'divide'" [class.btn-secondary]="selectedOperation !== 'divide'" (click)="setOperation('divide')">Divide</button>
              <button class="btn btn-outline" (click)="reset()">Reset</button>
            </div>

            @if (resultMessage) {
              <div class="result-box" [class.success]="isSuccess">
                <div class="result-label">Result Detail</div>
                <div class="result-msg">{{ resultMessage }}</div>
              </div>
            }
          </section>

          <aside class="stats-area glass">
            <div class="stats-header">Recent History</div>
            <div class="history-list">
              @for (item of history; track item.id) {
                <div class="history-item">
                  <div class="history-type">{{ item.type }}</div>
                  <div class="history-detail">{{ item.detail }}</div>
                </div>
              } @empty {
                <div class="empty-state">No operations yet.</div>
              }
            </div>
          </aside>
        </main>
      }

      <footer class="main-footer">
        &copy; 2026 Quanment Precision. All rights reserved.
      </footer>
    </div>
  `,
  animations: [
    trigger('fade', [
      transition(':enter', [style({ opacity: 0 }), animate('0.5s ease-out', style({ opacity: 1 }))]),
      transition(':leave', [animate('0.3s ease-in', style({ opacity: 0 }))]),
    ]),
  ],
  styles: [`
    :host { 
      display: block; 
      min-height: 100vh; 
      font-family: 'Inter', sans-serif; 
      color: #fff; 
      background: #0a0a14;
      color-scheme: dark;
    }
    option {
      background: #1a1a2e;
      color: #fff;
    }
    .app-container { 
      position: relative; 
      width: 100%; 
      min-height: 100vh; 
      background: #0a0a14; 
      display: flex; 
      flex-direction: column; 
    }
    .bg-mesh { position: absolute; top:0; left:0; right:0; bottom:0; background: radial-gradient(circle at 20% 30%, #4A6CF7 0%, transparent 40%), radial-gradient(circle at 80% 70%, #FF3D71 0%, transparent 40%); opacity: 0.15; z-index: 0; }
    .glass-overlay { position: absolute; top:0; left:0; right:0; bottom:0; backdrop-filter: blur(80px); z-index: 1; }
    .glass { background: rgba(255,255,255,0.05); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.1); border-radius: 24px; }
    .btn { padding: 0.8rem 1.5rem; border-radius: 12px; font-weight: 600; cursor: pointer; transition: all 0.3s; border: none; font-size: 0.85rem; }
    .btn-primary { background: #4A6CF7; color: #fff; box-shadow: 0 4px 15px rgba(74,108,247,0.3); }
    .btn-secondary { background: rgba(255,255,255,0.1); color: #fff; }
    .btn-secondary:hover { background: rgba(255,255,255,0.2); }
    .btn-outline { background: transparent; border: 1px solid rgba(255,255,255,0.1); color: #fff; }
    .btn:hover { transform: translateY(-2px); }
    .btn.active { background: #4A6CF7; box-shadow: 0 4px 15px rgba(74,108,247,0.3); }

    /* AUTH SECTION */
    .auth-layer { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; }
    .auth-card { width: 440px; padding: 3rem; text-align: center; }
    .auth-card .logo-area { margin-bottom: 2rem; justify-content: center; }
    .tabs { display: flex; background: rgba(255,255,255,0.05); border-radius: 12px; padding: 4px; margin-bottom: 2rem; }
    .tabs button { flex: 1; padding: 0.75rem; border-radius: 10px; border: none; background: transparent; color: rgba(255,255,255,0.5); font-weight: 600; cursor: pointer; transition: 0.3s; }
    .tabs button.active { background: rgba(255,255,255,0.1); color: #fff; }
    .form-group { text-align: left; margin-bottom: 1.5rem; }
    .form-group label { display: block; font-size: 0.7rem; color: rgba(255,255,255,0.4); margin-bottom: 0.5rem; letter-spacing: 1px; }
    .form-group input { width: 100%; box-sizing: border-box; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 1rem; border-radius: 10px; color: #fff; font-size: 1rem; }
    .login-btn { width: 100%; margin-top: 1rem; }
    .divider { position: relative; margin: 2rem 0; font-size: 0.7rem; color: rgba(255,255,255,0.3); }
    .divider::before, .divider::after { content:''; position: absolute; top:50%; width: 40%; height: 1px; background: rgba(255,255,255,0.1); }
    .divider::before { left:0; } .divider::after { right:0; }
    .google-btn { width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.75rem; }
    .google-btn img { width: 20px; }
    .auth-error { margin-top: 1.5rem; color: #FF3D71; font-size: 0.85rem; font-weight: 500; }

    /* LAYOUT */
    .main-header { position: relative; z-index: 10; padding: 1.5rem 3rem; display: flex; justify-content: space-between; align-items: center; }
    .user-pill { display: flex; align-items: center; gap: 1rem; background: rgba(255,255,255,0.05); padding: 0.5rem 1rem; border-radius: 50px; border: 1px solid rgba(255,255,255,0.1); }
    .logout-btn { background: transparent; border: none; color: #FF3D71; font-size: 0.8rem; font-weight: bold; cursor: pointer; }
    .logo-area { display: flex; align-items: center; gap: 1rem; }
    .logo-icon { width: 40px; height: 40px; background: linear-gradient(135deg, #4A6CF7, #FF3D71); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1.5rem; }
    .logo-text { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.5px; }
    .logo-text span { background: linear-gradient(135deg, #4A6CF7, #FF3D71); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    
    .content-grid { 
      position: relative; 
      z-index: 10; 
      flex: 1; 
      display: grid; 
      grid-template-columns: 240px 1fr 300px; 
      gap: 2rem; 
      padding: 1rem 3rem 2rem; 
    }
    .sidebar { background: rgba(255,255,255,0.03); border-radius: 20px; padding: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; }
    .nav-title { font-size: 0.7rem; letter-spacing: 2px; color: rgba(255,255,255,0.4); margin-bottom: 1rem; }
    .nav-item { background: transparent; border: none; color: rgba(255,255,255,0.6); padding: 1rem; border-radius: 12px; display: flex; align-items: center; gap: 1rem; cursor: pointer; transition: 0.3s; text-align: left; }
    .nav-item.active { background: linear-gradient(135deg, rgba(74,108,247,0.1), rgba(255, 61, 113, 0.05)); border: 1px solid rgba(74,108,247,0.3); color: #fff; }
    
    .measurement-card { padding: 3rem; display: flex; flex-direction: column; gap: 2.5rem; }
    .card-header h2 { font-size: 2.5rem; margin: 0; }
    .card-header p { color: rgba(255,255,255,0.5); }
    .converter-inputs { display: flex; align-items: center; gap: 2rem; }
    .input-group { flex: 1; display: flex; flex-direction: column; gap: 0.75rem; }
    .input-wrapper input { width: 100%; box-sizing: border-box; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 1.2rem; font-size: 1.5rem; color: #fff; outline:none; }
    .input-wrapper select { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 0.6rem; color: #fff; margin-top: 0.5rem; cursor: pointer; }
    .switch-icon { width: 50px; height: 50px; border-radius: 50%; background: rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center; cursor: pointer; margin-top: 2rem; transition: 0.3s; }
    .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .result-box { margin-top: 1rem; padding: 1.5rem; border-radius: 16px; background: rgba(74, 108, 247, 0.1); border: 1px solid rgba(74, 108, 247, 0.2); }
    .result-box.success { background: rgba(0, 255, 128, 0.05); border-color: rgba(0, 255, 128, 0.2); }
    .stats-area { padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .history-item { padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.05); }
    .history-type { font-size: 0.75rem; color: #4A6CF7; font-weight: bold; text-transform: uppercase; }
    .main-footer { padding: 1rem 3rem; text-align: center; font-size: 0.8rem; color: rgba(255,255,255,0.3); z-index: 10; }
  `],
})
export class AppComponent implements OnInit {
  apiUrl = 'http://localhost:8084/api/v1/quantities';
  authUrl = 'http://localhost:8084/api/v1/auth';
  
  isLoggedIn = false;
  authTab: 'login' | 'signup' = 'login';
  authData = { name: '', email: '', password: '' };
  authError = '';
  currentUser: any = null;

  measurementTypes: MeasurementType[] = [
    { id: 'LENGTH', label: 'Length', icon: '📏', description: 'Convert between Feet, Inches, Yards and Centimeters.', units: ['FEET', 'INCH', 'YARDS', 'CENTIMETERS'] },
    { id: 'VOLUME', label: 'Volume', icon: '🍶', description: 'Precision volume conversion for Litres and Gallons.', units: ['LITRE', 'MILLILITRE', 'GALLON'] },
    { id: 'WEIGHT', label: 'Weight', icon: '⚖️', description: 'Standard weight scale conversion.', units: ['KILOGRAM', 'GRAM', 'TONNE'] },
    { id: 'TEMPERATURE', label: 'Temperature', icon: '🌡️', description: 'Thermal conversion for Celsius and Fahrenheit.', units: ['CELSIUS', 'FAHRENHEIT'] },
  ];

  activeType = this.measurementTypes[0];
  fromValue: number | null = null;
  toValue: number | null = null;
  fromUnit = 'FEET';
  toUnit = 'INCH';
  resultMessage = '';
  isSuccess = false;
  history: any[] = [];
  selectedOperation: string = 'convert';

  constructor(private http: HttpClient) {}

  ngOnInit() {
    const savedUser = sessionStorage.getItem('quanment_user');
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser);
      this.isLoggedIn = true;
    }
  }

  handleAuth(event: Event) {
    event.preventDefault();
    this.authError = '';
    const endpoint = this.authTab === 'login' ? 'login' : 'signup';
    
    this.http.post<any>(`${this.authUrl}/${endpoint}`, this.authData).subscribe({
      next: (res) => {
        if (this.authTab === 'login') {
          this.currentUser = res;
          sessionStorage.setItem('quanment_user', JSON.stringify(res));
          this.isLoggedIn = true;
        } else {
          this.authTab = 'login';
          this.authError = '🎉 Registration successful! Please login.';
        }
      },
      error: (err) => this.authError = err.error?.message || 'Authentication failed'
    });
  }

  loginWithGoogle() {
    window.location.href = 'http://localhost:8084/oauth2/authorization/google';
  }

  logout() {
    sessionStorage.removeItem('quanment_user');
    this.isLoggedIn = false;
    this.currentUser = null;
  }

  setActiveType(type: MeasurementType) {
    this.activeType = type;
    this.fromUnit = type.units[0];
    this.toUnit = type.units[1] || type.units[0];
    this.reset();
  }

  performConversion(source: 'from' | 'to') {
    if (this.selectedOperation !== 'convert') return;
    if (this.fromValue === null && source === 'from') return;
    if (this.toValue === null && source === 'to') return;
    
    const body = {
      thisQuantityDTO: { value: source === 'from' ? this.fromValue : this.toValue, unit: source === 'from' ? this.fromUnit : this.toUnit, measurementType: this.activeType.id },
      thatQuantityDTO: { value: 0, unit: source === 'from' ? this.toUnit : this.fromUnit, measurementType: this.activeType.id }
    };
    this.http.post<any>(`${this.apiUrl}/convert`, body).subscribe({
      next: (res) => {
        if (source === 'from') this.toValue = parseFloat(res.resultValue.toFixed(4));
        else this.fromValue = parseFloat(res.resultValue.toFixed(4));
        this.isSuccess = true;
      }
    });
  }

  setOperation(op: string) {
    this.selectedOperation = op;
    if (op === 'convert') {
      this.performConversion('from');
    } else if (this.fromValue !== null && this.toValue !== null) {
      this.performApiAction(op);
    }
  }

  performApiAction(action: string) {
    if (this.fromValue === null || this.toValue === null) return;
    const body = {
      thisQuantityDTO: { value: this.fromValue, unit: this.fromUnit, measurementType: this.activeType.id },
      thatQuantityDTO: { value: this.toValue, unit: this.toUnit, measurementType: this.activeType.id }
    };
    this.http.post<any>(`${this.apiUrl}/${action}`, body).subscribe({
      next: (res) => {
        this.isSuccess = true;
        const unitStr = res.resultUnit ? ` ${res.resultUnit}` : '';
        if (action === 'compare') {
          this.resultMessage = res.resultString || (res.resultValue === 1 ? '✅ Matched!' : '❌ Not Matched');
        } else {
          this.resultMessage = `Result: ${res.resultValue}${unitStr}`;
        }
        this.history.unshift({ 
          id: Date.now(), 
          type: action, 
          detail: `${this.fromValue} ${this.fromUnit} ${this.getSymbol(action)} ${this.toValue} ${this.toUnit} = ${res.resultValue}${unitStr}` 
        });
      },
      error: (err) => {
        this.isSuccess = false;
        this.resultMessage = err.error?.message || 'Operation failed. Check if units are compatible.';
      }
    });
  }

  getSymbol(action: string): string {
    switch(action) {
      case 'add': return '+';
      case 'subtract': return '-';
      case 'divide': return '÷';
      case 'compare': return '==';
      case 'convert': return '→';
      default: return '?';
    }
  }

  swapUnits() {
    const tmp = this.fromUnit; this.fromUnit = this.toUnit; this.toUnit = tmp;
    this.performConversion('from');
  }

  reset() { this.fromValue = null; this.toValue = null; this.resultMessage = ''; }
}
