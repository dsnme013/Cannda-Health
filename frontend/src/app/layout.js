import { Inter } from 'next/font/google';
import './globals.css';
import Providers from './providers';
import toast, { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Healthcare Provider Search',
  description: 'Find healthcare providers, clinics, and book appointments near you',
  keywords: 'healthcare, doctors, clinics, appointments, medical',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-sm border-b">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                  <div className="flex items-center">
                    <a href="/" className="flex items-center">
                      <span className="text-2xl font-bold text-primary-600">
                        HealthFind
                      </span>
                    </a>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    
                      href="/search"
                      className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      Search
                    </a>
                    
                      href="/appointments"
                      className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      My Appointments
                    </a>
                    
                      href="/help"
                      className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      Help
                    </a>
                  </div>
                </div>
              </div>
            </nav>

            {/* Main Content */}
            <main>{children}</main>

            {/* Footer */}
            <footer className="bg-gray-800 text-white mt-auto">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
                    <ul className="space-y-2">
                      <li><a href="/search" className="hover:text-primary-400">Find a Doctor</a></li>
                      <li><a href="/search?walkin=true" className="hover:text-primary-400">Walk-in Clinics</a></li>
                      <li><a href="/search?virtual=true" className="hover:text-primary-400">Virtual Care</a></li>
                    </ul>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Emergency</h3>
                    <p className="text-red-400 font-bold">Call 911</p>
                    <p className="mt-2">For immediate medical emergencies</p>
                    <p className="mt-2">Telehealth: 1-866-797-0000</p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Contact</h3>
                    <p>Email: support@healthfind.com</p>
                    <p>Phone: 1-800-HEALTH-1</p>
                  </div>
                </div>
                
                <div className="mt-8 pt-8 border-t border-gray-700 text-center">
                  <p>&copy; 2024 HealthFind. All rights reserved.</p>
                </div>
              </div>
            </footer>
          </div>
          
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}