import {AdminFrame} from '../shared/admin-frame';
import {HomeEditor} from './home-editor';
import '../admin.css';
import '../shared/content-admin.css';
import './home-editor.css';
export const metadata={title:'Giao diện trang chủ',robots:{index:false,follow:false}};
export default function Page(){return <AdminFrame title="Giao diện trang chủ" active="home-layout"><HomeEditor/></AdminFrame>;}
