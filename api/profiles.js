export const access = 'user';
export const methods = ['GET', 'POST'];

export default async function (req, res) {
  return res.status(410).json({
    error:
      'Profile switching is disabled. Please sign in with your Email and Password.',
  });
}
