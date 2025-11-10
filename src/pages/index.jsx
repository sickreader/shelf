import Layout from "./Layout.jsx";

import Home from "./Home";

import BlogPostDetail from "./BlogPostDetail";

import BlogPostEditor from "./BlogPostEditor";

import Guestbook from "./Guestbook";

import Profile from "./Profile";

import Admin from "./Admin";

import AdminCategories from "./AdminCategories";

import AdminContent from "./AdminContent";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Home: Home,
    
    BlogPostDetail: BlogPostDetail,
    
    BlogPostEditor: BlogPostEditor,
    
    Guestbook: Guestbook,
    
    Profile: Profile,
    
    Admin: Admin,
    
    AdminCategories: AdminCategories,
    
    AdminContent: AdminContent,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Home />} />
                
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/BlogPostDetail" element={<BlogPostDetail />} />
                
                <Route path="/BlogPostEditor" element={<BlogPostEditor />} />
                
                <Route path="/Guestbook" element={<Guestbook />} />
                
                <Route path="/Profile" element={<Profile />} />
                
                <Route path="/Admin" element={<Admin />} />
                
                <Route path="/AdminCategories" element={<AdminCategories />} />
                
                <Route path="/AdminContent" element={<AdminContent />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}