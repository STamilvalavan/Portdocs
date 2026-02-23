# DMS-Frontend

Front end for a comprehensive Document Management System (DMS).

## Description

This project is the frontend for a feature-rich Document Management System. It provides a user-friendly interface for managing documents, users, and organizations. The application is built with React and utilizes a modern tech stack to deliver a responsive and efficient user experience.

## Features

*   **User Management:**
    *   Create, update, and view user profiles.
    *   Manage user roles and permissions.
    *   View lists of active and deleted users.
*   **Organization Management:**
    *   Create and update company and organization details.
    *   View lists of organizations.
    *   Handle organization-related pending and deleted lists.
*   **Document Handling:**
    *   Upload and manage documents.
    *   Search for documents with advanced filters, including date ranges.
    *   View document lists and details.
*   **Auditing and Reconciliation:**
    *   Track system activities through audit logs.
    *   Admin-level reconciliation features.
*   **Authentication:**
    *   Secure user login.
    *   Password reset and recovery functionality.
*   **Dashboards:**
    *   Customized dashboards for different user roles (Admin, Product Owner, Reviewer, Uploader, Viewer).
    *   Data visualization with charts and analytics.
*   **Profile Management:**
    *   Users can manage their own profiles and settings.
*   **Notifications:**
    *   In-app notification system.

## Tech Stack

*   **Framework:** React
*   **UI Libraries:**
    *   Material-UI (MUI)
    *   NextUI
    *   CoreUI
    *   React-Bootstrap
*   **Routing:** React Router
*   **State Management:** (Implicitly through component state and context)
*   **API Communication:** Axios
*   **Charting:**
    *   Chart.js
    *   ApexCharts
    *   Recharts
*   **Styling:** CSS, Framer Motion
*   **Form Handling:** Formik (likely, based on common React practices)
*   **File Handling:**
    *   React-PDF
    *   jsPDF
    *   Jszip

## Getting Started

### Prerequisites

*   Node.js (v14 or later)
*   npm or yarn

### Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    ```
2.  Navigate to the project directory:
    ```bash
    cd DMS_Frontend_New
    ```
3.  Install the dependencies:
    ```bash
    npm install
    ```

### Running the Application

To run the application in development mode, use the following command:

```bash
npm start
```

This will open the application in your default browser at `http://localhost:3000`.

## Available Scripts

In the project directory, you can run:

*   `npm start`: Runs the app in the development mode.
*   `npm test`: Launches the test runner in the interactive watch mode.
*   `npm run build`: Builds the app for production to the `build` folder.
*   `npm run eject`: Removes the single dependency and copies all the configuration files and transitive dependencies (webpack, Babel, ESLint, etc.) right into your project. **Note: this is a one-way operation.**


## Typography and Colors

### Font Sizes

The following font sizes are used throughout the application:

*   `9px`
*   `11px`
*   `12px`
*   `13px`
*   `14px`
*   `15px`
*   `16px`
*   `18px`
*   `20px`
*   `21px`
*   `22px`
*   `24px`
*   `25px`
*   `28px`
*   `30px`
*   `0.65rem`
*   `0.75rem`
*   `0.8rem`
*   `0.85rem`
*   `0.875rem`
*   `0.9rem`
*   `1rem`
*   `1.25rem`
*   `1.5rem`
*   `2em`
*   `3em`
*   `small`
*   `inherit`

### Colors

The application uses a diverse color palette, including hex codes, named colors, and CSS variables.

**Hex Codes:**
*   `#000`
*   `#000000`
*   `#000b58` (var(--dark-blue))
*   `#001070`
*   `#003161` (var(--navy-blue))
*   `#004d4b` (var(--darker-teal))
*   `#0056b3`
*   `#006a67` (var(--teal))
*   `#007bff`
*   `#059669`
*   `#064e3b`
*   `#0b3041`
*   `#10b981`
*   `#155724` (var(--dark-green))
*   `#1976d2`
*   `#218838`
*   `#28a745`
*   `#2c5f7d`
*   `#333`
*   `#34727f`
*   `#3498db`
*   `#3b3939`
*   `#3d5fc7`
*   `#4285f4`
*   `#495057`
*   `#4b6f87`
*   `#4CAF50`
*   `#4d90fe`
*   `#4e0606`
*   `#555`
*   `#5fc3d7`
*   `#666`
*   `#6c63ff`
*   `#6c757d`
*   `#721c24` (var(--dark-red))
*   `#777`
*   `#854d0e`
*   `#888`
*   `#8dddb4`
*   `#8ed973`
*   `#991b1b`
*   `#999`
*   `#9c9a9a`
*   `#9ca3af`
*   `#aaa`
*   `#c3e6cb`
*   `#c82333`
*   `#ccc`
*   `#cccccc`
*   `#ced4da`
*   `#d1fae5`
*   `#d4edda` (var(--light-green))
*   `#d5d5d5`
*   `#d9534f`
*   `#d9e2f3`
*   `#dc2626`
*   `#dc3545`
*   `#de0f0f`
*   `#ddd`
*   `#e0e0e0`
*   `#e03e3e`
*   `#e5e7eb`
*   `#e9ffe9`
*   `#E6E6E6`
*   `#ef4444`
*   `#f0f0f0`
*   `#f1f1f1`
*   `#f2f2f2`
*   `#f3f4f6`
*   `#f4f4f4`
*   `#f5c6cb`
*   `#f5f5f5`
*   `#f8d7da` (var(--light-red))
*   `#f8f9fa`
*   `#f8f9ff`
*   `#f9f9f9`
*   `#f9fafb`
*   `#fad1d1`
*   `#fee2e2`
*   `#fef3c7`
*   `#ff4141` (var(--bright-red))
*   `#ff4747`
*   `#ff4c4c`
*   `#ff4d4f`
*   `#fff`
*   `#fff4b7`
*   `#fffefe`

**Color Names:**
*   `black`
*   `blue`
*   `darkred`
*   `green`
*   `grey`
*   `red`
*   `transparent`
*   `white`
*   `yellow`

**CSS Variables:**
*   `--dark-blue`
*   `--light-teal`
*   `--mid-blue`
*   `--teal`
*   `--white`
*   `--border-color`
*   `--template-palette-text-secondary`
