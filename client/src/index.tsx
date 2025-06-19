import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

import { registerLicense } from '@syncfusion/ej2-base';

// Registering Syncfusion license key
registerLicense('ORg4AjUWIQA/Gnt2XFhhQlJHfV5AQmBIYVp/TGpJfl96cVxMZVVBJAtUQF1hTH5Vd0RjUXxbc3RWRGZfWkZ/');

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);
