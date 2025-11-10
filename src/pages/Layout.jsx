
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, PenTool, Menu, X, LogIn, LogOut, User, Settings, Feather, MessageSquare } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger } from
"@/components/ui/dropdown-menu";

export default function Layout({ children, currentPageName }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        setCurrentUser(null);
      }
    };
    fetchUser();
  }, []);

  const isAdmin = currentUser?.role === "admin";
  const displayName = currentUser?.display_name || currentUser?.full_name;

  const navItems = [
  { name: "Guest", path: createPageUrl("Guestbook"), icon: MessageSquare }];


  if (isAdmin) {
    navItems.push({ name: "Write", path: createPageUrl("BlogPostEditor"), icon: PenTool });
    navItems.push({ name: "Admin", path: createPageUrl("Admin"), icon: Settings });
  }

  const handleLogout = () => {
    base44.auth.logout();
  };

  const handleLogin = () => {
    base44.auth.redirectToLogin(window.location.pathname);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F9F7F5' }}>
      <style>{`
        @import url("https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-gov.min.css");
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@200;300;400;500;600;700;900&display=swap');

        :root {
          --primary: #6E9C83;
          --primary-dark: #5a8270;
          --primary-light: #8ab09a;
          --accent: #D9A4AD;
          --background: #F9F7F5;
          --card-bg: #EFEAE6;
          --text: #2B2B2B;
          --text-light: #7A7070;
          --border: #CFC7C3;
          --secondary-blue: #BACDD1;
          --secondary-purple: #BFB0BD;
          
          --font-sans: "Pretendard GOV Variable", -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
          --font-serif: "Noto Serif KR", serif;
        }

        * {
          font-family: var(--font-sans);
        }

        body {
          font-size: 17px;
          line-height: 1.7;
          color: var(--text);
          font-family: var(--font-sans);
        }

        * {
          scrollbar-width: thin;
          scrollbar-color: var(--primary-light) var(--border);
        }

        *::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        *::-webkit-scrollbar-track {
          background: var(--border);
          border-radius: 10px;
        }

        *::-webkit-scrollbar-thumb {
          background: var(--primary-light);
          border-radius: 10px;
        }

        *::-webkit-scrollbar-thumb:hover {
          background: var(--primary);
        }

        /* Serif 폰트가 필요한 경우를 위한 클래스 */
        .font-serif {
          font-family: var(--font-serif);
        }

        /* 본문 인용구나 특정 섹션에 serif 적용 */
        blockquote {
          font-family: var(--font-serif);
        }
      `}</style>

      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg shadow-sm" style={{ borderBottom: '1px solid #CFC7C3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to={createPageUrl("Home")} className="flex items-center space-x-2 group">
              <div className="w-10 h-10 rounded-full flex items-center justify-center transform group-hover:scale-105 transition-transform duration-200 shadow-md" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                <Feather className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold hidden sm:block" style={{ color: '#6E9C83' }}>sickreader place

              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                    isActive ?
                    "font-medium" :
                    ""}`
                    }
                    style={isActive ? { backgroundColor: '#EFEAE6', color: '#6E9C83' } : { color: '#7A7070' }}>

                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>);

              })}

              {/* User Menu */}
              {currentUser &&
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="ml-2 flex items-center gap-2" style={{ color: '#2B2B2B' }}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                        <User className="w-4 h-4 text-white" />
                      </div>
                      <span className="font-medium">{displayName}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="flex flex-col">
                        <span className="font-semibold" style={{ color: '#2B2B2B' }}>{displayName}</span>
                        <span className="text-xs" style={{ color: '#7A7070' }}>{currentUser.email}</span>
                        {isAdmin &&
                      <span className="text-xs font-medium mt-1" style={{ color: '#6E9C83' }}>관리자</span>
                      }
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link to={createPageUrl("Profile")} className="flex items-center">
                        <Settings className="w-4 h-4 mr-2" />
                        프로필 설정
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600">
                      <LogOut className="w-4 h-4 mr-2" />
                      로그아웃
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 rounded-lg transition-colors duration-200"
              style={{ color: '#7A7070' }}>

              {isMenuOpen ?
              <X className="w-6 h-6" /> :

              <Menu className="w-6 h-6" />
              }
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen &&
        <div className="md:hidden bg-white/95 backdrop-blur-lg" style={{ borderTop: '1px solid #CFC7C3' }}>
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive ? "font-medium" : ""}`
                  }
                  style={isActive ? { backgroundColor: '#EFEAE6', color: '#6E9C83' } : { color: '#7A7070' }}>

                    <Icon className="w-5 h-5" />
                    <span>{item.name}</span>
                  </Link>);

            })}

              {/* Mobile User Menu */}
              {currentUser &&
            <div className="pt-3" style={{ borderTop: '1px solid #CFC7C3' }}>
                  <div className="space-y-2">
                    <div className="px-4 py-2">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                          <User className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold" style={{ color: '#2B2B2B' }}>{displayName}</p>
                          <p className="text-xs" style={{ color: '#7A7070' }}>{currentUser.email}</p>
                          {isAdmin &&
                      <span className="text-xs font-medium" style={{ color: '#6E9C83' }}>관리자</span>
                      }
                        </div>
                      </div>
                    </div>
                    <Link
                  to={createPageUrl("Profile")}
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center px-4 py-3 rounded-lg transition-all duration-200"
                  style={{ color: '#7A7070' }}>

                      <Settings className="w-5 h-5 mr-3" />
                      프로필 설정
                    </Link>
                    <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50">

                      <LogOut className="w-4 h-4 mr-2" />
                      로그아웃
                    </Button>
                  </div>
                </div>
            }
            </div>
          </div>
        }
      </nav>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>

      {/* Footer */}
      <footer className="bg-white/50 backdrop-blur-sm mt-auto" style={{ borderTop: '1px solid #CFC7C3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col items-center justify-center gap-4">
            <p className="text-sm" style={{ color: '#7A7070' }}>© 2025 sickreader. Made with base44</p>
            
            {!currentUser &&
            <button
              onClick={handleLogin}
              className="text-xs flex items-center gap-1 transition-colors duration-200"
              style={{ color: '#BFB0BD' }}>

                <LogIn className="w-3 h-3" />
                <span>Login</span>
              </button>
            }
          </div>
        </div>
      </footer>
    </div>);

}
