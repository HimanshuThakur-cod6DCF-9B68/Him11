/**
 * Public browser configuration for the portfolio CMS.
 * Replace the empty values with the Supabase Project URL and publishable/anon key.
 * Never put a Supabase service_role key or a user password in this file.
 */
(function (global) {
  global.CMS_SUPABASE_CONFIG = {
    url: "https://jnxpweismdccjxpthhmy.supabase.co",
    anonKey: "sb_publishable_dm8xZHHWs2wXrtqikhFS5g_eTB9sVrY",
    bucket: "portfolio-media",
    contentTable: "portfolio_content",
    contentId: "site",
    inquiriesTable: "inquiries"
  };
})(window);
