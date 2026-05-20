# StudyTour Admin

React-based admin panel for managing the StudyTour platform.

## Tech Stack

- **React 19** + **Vite 8**
- **Ant Design 6** + **@ant-design/icons**
- **React Router 7**
- **Axios** for API calls
- **dayjs** for date formatting
- **react-easy-crop** for image cropping

## Features

- **Login** for main admin and sub-accounts with permission-based menu filtering
- **Dashboard** with key statistics
- **User management**
  - Tabs: pending approval / all users
  - Search by nickname / real name / phone
  - Filter by level
  - Approve, edit profile, change level, change status
- **Activity management**
  - Create with image cropper (WeChat carousel ratio 686:320)
  - Edit existing activities
  - Auto status transitions (no manual start/end needed)
  - View participants, batch check-in / mark absent
  - Score signed-in participants for finished activities
- **Task management**
  - Filter: all / in progress / completed
  - Publish, edit, manually end
  - Acceptance tab with badge for pending reviews
  - Detail modal with task info, user info, proof images
- **Score management**
  - Three tabs: video / offline activity / offline mentor
  - Lists all users with average scores
- **Withdrawal management**
  - Tabs: all withdrawals / pending review
  - Approve (mark as paid) or reject
- **Sub-account / permission management** (main admin only)
  - Create sub-accounts with granular permissions
- **Public content management**
  - Edit privacy policy / user agreement
- **Pending count badges** on left menu items (users / tasks / withdrawals)

## Project Structure

```
src/
├── App.jsx              # Router config
├── main.jsx             # Entry point
├── api/
│   └── request.js       # Axios instance + interceptors
├── components/
│   ├── Layout.jsx       # Sider + content layout with permission filtering
│   └── ImageCropper.jsx # Reusable cropper modal
└── pages/
    ├── Login.jsx
    ├── Dashboard.jsx
    ├── Users.jsx
    ├── Activities.jsx
    ├── Tasks.jsx
    ├── Scores.jsx
    ├── Withdrawals.jsx
    ├── SubAccounts.jsx
    └── PublicContent.jsx
```

## Getting Started

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:5173`. Make sure the backend is running at `http://localhost:8080`.

## Build for Production

```bash
npm run build
```

Output is in `dist/`.

## Backend API Base URL

Configured in `src/api/request.js`:
```js
baseURL: 'http://localhost:8080'
```

Adjust this for deployment.

## License

Private project.
