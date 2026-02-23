import React from 'react';
import Header from '../components/header/header';
import AsideBar from '../components/Asidebar/AsideBar';
import { useLocation } from 'react-router-dom';

const CompanyCreation = () => {
  const location = useLocation();

  return (
    <>
      {location.pathname !== '/sign-up' && (
        <div className='Asidebar-header-mobile' style={{width: '100%', top: '0', zIndex:'3000', position: 'relative'}}>
          <Header/>
          <AsideBar/>
        </div>
      )}
      {/* Other page content can go here */}
    </>
  );
};

export default CompanyCreation;
