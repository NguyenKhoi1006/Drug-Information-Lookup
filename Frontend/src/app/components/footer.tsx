import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import styled from 'styled-components';

const StyledLink = styled.a`
    text-decoration: none;
    color: black;

    &:hover {
        color: #04ac0cff;
    }
`;

export function FooterComponent() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative">
      {/* Main Footer Content - Hidden on mobile, shown on lg+ */}
      <section className="pt-8 hidden lg:block">
        <div className="max-w-8xl mx-30 px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            
            {/* Brand Section */}
            <div className="lg:col-span-1">
              <h1 className="text-2xl font-bold text-teal-600 mb-4" style={{ color: '#04ac0cff' }}>
                PK MedLab
              </h1>
              <h6 className="text-xs uppercase font-bold text-slate-700 mb-4 tracking-wide">
                Trợ lý An toàn Dược phẩm Cá nhân
              </h6>
              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                Hệ thống tiên phong ứng dụng công nghệ cảnh báo sớm tương tác thuốc và tra cứu dữ liệu dược chất toàn cầu. Chúng tôi đồng hành cùng bạn trong việc kiểm soát an toàn sử dụng thuốc mọi lúc, mọi nơi.
              </p>
              <hr className="border-slate-300 my-4" />
              <p className="text-slate-500 text-xs italic">
                *Thông tin mang tính tham khảo, không thay thế tư vấn, chẩn đoán hoặc điều trị của nhân viên y tế.
              </p>
            </div>

            {/* Tra Cứu Thuốc */}
            <div>
              <h4 className="text-sm uppercase text-slate-800 mb-6 tracking-wide" style={{fontWeight: 'bold'}}>
                Tra Cứu Thuốc
              </h4>
              <ul className="space-y-3">
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Tra cứu theo tên thuốc
                  </StyledLink>
                </li>
                <li>
                  <StyledLink    
                    href="#" 
                    className="text-slate-600 hover:text-teal-600 text-sm transition-colors duration-300 flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Tra cứu theo độ tuổi
                  </StyledLink>
                </li>
                <li>
                  <StyledLink 
                    href="#" 
                    className=" text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Nhóm dược lý
                  </StyledLink>
                </li>
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Tương tác thuốc
                  </StyledLink>
                </li>
              </ul>
            </div>

            {/* Kiến Thức & Dữ Liệu */}
            <div>
              <h4 className="text-sm uppercase text-slate-800 mb-6 tracking-wide" style={{fontWeight: 'bold'}}>
                Kiến Thức & Dữ Liệu
              </h4>
              <ul className="space-y-3">
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Kiến thức dược học
                  </StyledLink>
                </li>
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Cảnh báo & chống chỉ định
                  </StyledLink>
                </li>
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Nguồn dữ liệu
                  </StyledLink>
                </li>
                <li>
                  <StyledLink 
                    href="#" 
                    className="text-sm flex items-center gap-2"
                  >
                    <span className="w-1 h-1 bg-black rounded-full"></span>
                    Tìm hiểu thêm
                  </StyledLink>
                </li>
              </ul>
            </div>

            {/* Liên Hệ & Pháp Lý */}
            <div>
              <h4 className="text-sm uppercase text-slate-800 mb-6 tracking-wide" style={{fontWeight: 'bold'}}>
                Liên Hệ & Pháp Lý
              </h4>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-3 text-slate-600 text-sm">
                  <MapPin size={16} className="text-teal-600 flex-shrink-0" />
                  <StyledLink>Hà Nội, Việt Nam</StyledLink>
                </li>
                <li className="flex items-center gap-3 text-slate-600 text-sm">
                  <Mail size={16} className="text-teal-600 flex-shrink-0" />
                  <StyledLink href="mailto:contact@pkmedlab.vn" className="hover:text-teal-600 transition-colors">
                    contact@pkmedlab.vn
                  </StyledLink>
                </li>
                <li className="flex items-center gap-3 text-slate-600 text-sm">
                  <Phone size={16} className="text-teal-600 flex-shrink-0" />
                  <StyledLink href="tel:08xxxxxxxx" className="hover:text-teal-600 transition-colors">
                    08xx xxx xxx
                  </StyledLink>
                </li>
              </ul>
              <div className="space-x-4 text-xs">
                <StyledLink href="#" className="text-slate-600 hover:text-teal-600 transition-colors">
                  Điều khoản sử dụng
                </StyledLink>
                <span className="text-slate-400">|</span>
                <StyledLink href="#" className="text-slate-600 hover:text-teal-600 transition-colors">
                  Chính sách bảo mật
                </StyledLink>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Copyright - Always visible on all screen sizes */}
      <div className="text-center py-4 px-2 font-semibold text-xs lg:text-sm lg:mt-[-50px]">
        © {currentYear} TRỢ LÝ AN TOÀN DƯỢC PHẨM CÁ NHÂN PK MEDLAB. All rights reserved.
      </div>
    </footer>
  );
}