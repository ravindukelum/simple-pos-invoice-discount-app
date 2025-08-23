# Simple POS Invoice Discount Application

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

A comprehensive Point of Sale (POS) application with advanced invoice management, discount calculations, and inventory tracking capabilities. Built with modern web technologies for small to medium businesses.

## 🚀 Features

### 💰 Sales Management
- **Multi-line Invoices**: Create detailed invoices with multiple items
- **Advanced Discounts**: Support for percentage and fixed amount discounts
- **Customer Management**: Store and manage customer information
- **Payment Tracking**: Multiple payment methods and status tracking
- **Invoice Generation**: Professional PDF invoice generation

### 📦 Inventory Management
- **Real-time Stock Tracking**: Automatic inventory updates
- **Low Stock Alerts**: Configurable threshold notifications
- **SKU Management**: Unique product identification
- **Buy/Sell Price Tracking**: Profit margin calculations

### 👥 Partner & Investment Tracking
- **Partner Management**: Track business partners
- **Investment Transactions**: Record and monitor investments
- **Financial Reporting**: Investment tracking and reporting

### ⚙️ Business Configuration
- **Customizable Settings**: Currency, tax rates, business details
- **Invoice Customization**: Logo, notes, terms, and branding
- **Multi-currency Support**: Flexible currency configuration
- **Tax Management**: Configurable tax rates and labels

### 🔐 Security & Authentication
- **User Authentication**: Secure login/registration system
- **Row Level Security**: Database-level access control
- **Data Isolation**: User-specific data separation
- **Session Management**: Secure session handling

## 🛠️ Technology Stack

### Frontend
- **React 18**: Modern React with hooks and functional components
- **TypeScript**: Type-safe development
- **Vite**: Fast build tool and development server
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Beautiful icon library

### Backend & Database
- **Supabase**: Backend-as-a-Service platform
- **PostgreSQL**: Robust relational database
- **Row Level Security**: Database-level security
- **Real-time Subscriptions**: Live data updates

### Additional Libraries
- **html2canvas**: Screenshot generation for invoices
- **jsPDF**: PDF generation capabilities
- **React Context**: State management
- **Custom Hooks**: Reusable logic components

## 📋 Prerequisites

- **Node.js**: Version 18.0.0 or higher
- **npm**: Version 8.0.0 or higher
- **Supabase Account**: For backend services
- **Modern Browser**: Chrome, Firefox, Safari, or Edge

## 🚀 Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/your-username/simple-pos-invoice-discount-app.git
cd simple-pos-invoice-discount-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Supabase Configuration

1. Create a new project at [supabase.com](https://supabase.com)
2. Copy the contents of `fresh-supabase-setup.sql`
3. Paste and execute in the Supabase SQL Editor
4. Get your project URL and API key from Settings → API
5. Update your `.env` file with the credentials

### 5. Start Development Server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📖 Documentation

Comprehensive documentation is available in the following files:

### 📚 Core Documentation
- **[System Documentation](./SYSTEM_DOCUMENTATION.md)**: Complete system overview, architecture, and specifications
- **[API Specifications](./API_SPECIFICATIONS.md)**: Detailed API documentation and integration guide
- **[Deployment Guide](./DEPLOYMENT_GUIDE.md)**: Step-by-step deployment instructions

### 🗄️ Database Documentation
- **[Database Setup](./DATABASE_SETUP.md)**: Database configuration and setup guide
- **[Supabase Setup Guide](./SUPABASE_SETUP_GUIDE.md)**: Detailed Supabase project setup
- **[Database Schema](./fresh-supabase-setup.sql)**: Complete SQL schema definition

### 🏗️ Architecture Diagrams
- **[System Architecture](./architecture-diagram.svg)**: Visual system architecture overview
- **[Component Interactions](./component-interaction-diagram.svg)**: Component relationship diagram

## 🏗️ Project Structure

```
simple-pos-invoice-discount-app/
├── src/
│   ├── components/           # React components
│   │   ├── AddSaleModal.tsx  # Sales transaction modal
│   │   ├── BusinessSettings.tsx # Business configuration
│   │   └── InventoryAlert.tsx   # Stock alert component
│   ├── hooks/               # Custom React hooks
│   │   ├── useInventoryManager.ts # Inventory management
│   │   └── useErrorHandler.ts     # Error handling
│   ├── utils/               # Utility functions
│   │   └── migrationManager.ts    # Database migrations
│   ├── App.tsx              # Main application component
│   ├── main.tsx             # Application entry point
│   ├── types.ts             # TypeScript type definitions
│   ├── AuthContext.tsx      # Authentication context
│   ├── DatabaseService.ts   # Database service layer
│   └── supabase.ts          # Supabase client configuration
├── public/                  # Static assets
├── docs/                    # Documentation files
├── .env                     # Environment variables
├── package.json             # Project dependencies
├── tsconfig.json            # TypeScript configuration
├── vite.config.ts           # Vite configuration
└── tailwind.config.js       # Tailwind CSS configuration
```

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build            # Build for production
npm run preview          # Preview production build

# Code Quality
npm run lint             # Run ESLint
npm run type-check       # TypeScript type checking
npm run format           # Format code with Prettier

# Deployment
npm run deploy           # Deploy to GitHub Pages
```

## 🚀 Deployment Options

The application can be deployed on various platforms:

### Recommended Platforms
- **[Vercel](https://vercel.com)**: Optimized for React applications
- **[Netlify](https://netlify.com)**: Easy deployment with Git integration
- **[GitHub Pages](https://pages.github.com)**: Free hosting for public repositories

### Docker Deployment
Docker configuration is available for containerized deployments.

See the [Deployment Guide](./DEPLOYMENT_GUIDE.md) for detailed instructions.

## 🔐 Security Features

- **Row Level Security (RLS)**: Database-level access control
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Client and server-side validation
- **HTTPS Enforcement**: Secure data transmission
- **Environment Variable Protection**: Secure configuration management

## 🎯 Key Components

### Core Application (`App.tsx`)
- Central state management
- Route handling
- Authentication integration
- Real-time data synchronization

### Authentication (`AuthContext.tsx`)
- User registration and login
- Session management
- Protected route handling

### Database Service (`DatabaseService.ts`)
- Data persistence layer
- Schema migration management
- CRUD operations
- Data validation

### Custom Hooks
- **`useInventoryManager`**: Inventory tracking and alerts
- **`useErrorHandler`**: Centralized error management

## 📊 Data Models

### Core Entities
- **Items**: Product inventory with SKU, pricing, and stock levels
- **Sales**: Transaction records with customer and payment details
- **Partners**: Business partner information
- **Investments**: Financial transaction tracking
- **Settings**: Business configuration and preferences

### Database Schema
The application uses a flexible JSONB-based schema with individual tables for performance optimization.

## 🔄 Migration System

Built-in database migration system handles schema updates:
- **Version 0 → 1**: Basic structure setup
- **Version 1 → 2**: Enhanced business settings
- **Version 2 → 3**: Advanced discount features

## 🎨 UI/UX Features

- **Responsive Design**: Mobile-first approach
- **Modern Interface**: Clean and intuitive design
- **Real-time Updates**: Live data synchronization
- **Accessibility**: WCAG compliance considerations
- **Dark Mode Ready**: Prepared for theme switching

## 🧪 Testing Strategy

### Manual Testing Checklist
- [ ] User authentication flow
- [ ] CRUD operations for all entities
- [ ] Invoice generation and PDF export
- [ ] Inventory tracking and alerts
- [ ] Responsive design across devices
- [ ] Data persistence and synchronization

### Automated Testing (Future Enhancement)
- Unit tests for utility functions
- Integration tests for API endpoints
- E2E tests for critical user flows

## 🚀 Performance Optimizations

- **Code Splitting**: Lazy loading of components
- **Bundle Optimization**: Tree shaking and minification
- **Database Indexing**: Optimized query performance
- **Caching Strategy**: Efficient data caching
- **Image Optimization**: Compressed assets

## 🔮 Future Enhancements

### Planned Features
- [ ] Multi-location support
- [ ] Advanced reporting and analytics
- [ ] Barcode scanning integration
- [ ] Email invoice delivery
- [ ] Mobile application
- [ ] API for third-party integrations
- [ ] Advanced user roles and permissions
- [ ] Automated backup system

### Technical Improvements
- [ ] Comprehensive test suite
- [ ] Performance monitoring
- [ ] Error tracking integration
- [ ] Advanced caching strategies
- [ ] Offline functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Maintain consistent code formatting
- Write descriptive commit messages
- Update documentation for new features
- Test thoroughly before submitting

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Getting Help
- **Documentation**: Check the comprehensive docs in this repository
- **Issues**: Report bugs or request features via GitHub Issues
- **Discussions**: Join community discussions for questions and ideas

### Troubleshooting
Common issues and solutions are documented in the [Deployment Guide](./DEPLOYMENT_GUIDE.md#troubleshooting).

## 🙏 Acknowledgments

- **Supabase**: For providing an excellent Backend-as-a-Service platform
- **Vite**: For the fast and efficient build tool
- **React Team**: For the amazing frontend framework
- **Tailwind CSS**: For the utility-first CSS framework
- **Open Source Community**: For the incredible tools and libraries

## 📈 Project Status

- **Current Version**: 1.0.0
- **Status**: Active Development
- **Last Updated**: January 2025
- **Maintenance**: Actively maintained

---

**Built with ❤️ for small businesses worldwide**

For more information, please refer to the comprehensive documentation files included in this repository.