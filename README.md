# QuizApp

QuizApp is a full-stack web application that allows users to create, share, and take quizzes. It features AI-powered quiz generation, user authentication, and leaderboards to track progress and compete with others.

## Features

- **User Authentication:** Secure user registration and login functionality.
- **Create & Manage Quizzes:** Authenticated users can create, edit, and delete their own quizzes.
- **AI Quiz Generation:** Automatically generate quizzes on any topic using the Google Generative AI API.
- **Take Quizzes:** Users can take quizzes created by others and view their scores upon completion.
- **Leaderboards:** View leaderboards for each quiz to see how you rank against other players.
- **Responsive Design:** The application is fully responsive and works seamlessly on desktops, tablets, and mobile devices.

## Technologies Used

- **Frontend:**

  - [Next.js](https://nextjs.org/) - React framework for building server-side rendered and static web applications.
  - [React](https://reactjs.org/) - A JavaScript library for building user interfaces.
  - [Tailwind CSS](https://tailwindcss.com/) - A utility-first CSS framework for rapid UI development.
  - [React Icons](https://react-icons.github.io/react-icons/) - A collection of popular icon libraries for React.

- **Backend:**

  - [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction) - For building the backend API.
  - [MongoDB](https://www.mongodb.com/) - A NoSQL database for storing user and quiz data.
  - [Mongoose](https://mongoosejs.com/) - An ODM library for MongoDB and Node.js.
  - [bcryptjs](https://github.com/dcodeIO/bcrypt.js) - For hashing user passwords.
  - [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) - For implementing JSON Web Tokens (JWT) for authentication.

- **AI:**
  - [@google/generative-ai](https://github.com/google/generative-ai-js) - Google's Generative AI SDK for JavaScript.

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- MongoDB Atlas account or a local MongoDB instance

### Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/ShubhamP528/nextQuizen.git
    cd nextQuizen
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Set up environment variables:**

    Create a `.env.local` file in the root of your project and add the following environment variables:

    ```env
    MONGODB_URI=<your_mongodb_uri>
    JWT_SECRET=<your_jwt_secret>
    GOOGLE_API_KEY=<your_google_api_key>
    ```

4.  **Run the development server:**

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Available Scripts

- `npm run dev`: Runs the app in development mode.
- `npm run build`: Builds the app for production.
- `npm run start`: Starts the production server.
- `npm run lint`: Lints the code.

## Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement".

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## License

Distributed under the MIT License. See `LICENSE` for more information.
