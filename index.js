import "dotenv/config";

import app from "./src/app.js";

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8000;

  app.listen(PORT, () => {
    console.log(`Kindora server running on port ${PORT}`);
  });
}

export default app;