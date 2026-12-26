import { FaHome, FaFolderOpen, FaLayerGroup, FaUser, FaEnvelope } from 'react-icons/fa';

// In page order. Each id matches a section on the page.
export const TABS = [
  { id: 'home', label: 'Home', Icon: FaHome },
  { id: 'projects', label: 'Projects', Icon: FaFolderOpen },
  { id: 'stack', label: 'Stack', Icon: FaLayerGroup },
  { id: 'about', label: 'About', Icon: FaUser },
  { id: 'contact', label: 'Contact', Icon: FaEnvelope },
];
