export const access = 'user';
export const methods = ['POST'];

export default async function (req, res) {
  return res.status(410).json({
    error:
      'Profile switching is disabled. Please use /api/session/login with Email and Password.',
  });
}
