# Do the account forms say which emails are registered? 30 November 2026

Each flow that takes or learns an email was run for an address with an account and one without, comparing message, status, redirect and time. Everything ran on throwaway databases on one machine, with made-up addresses; the Google and Apple answers were stood in for.

| Flow | Result | Limit on repeats | Notes |
| --- | --- | --- | --- |
| Sign-up, form | **Reported, not fixed** | 5 an hour per client address, 3 a day per inbox, counted before the lookup | See "Open" below |
| Sign-in, form | **Fixed** | 20 per client address and 8 per address and email in 15 minutes, 40 an hour per email | Messages already matched. An account whose hash predates the cost rise answered in 45 ms against about 320 ms, and the first unknown address after a restart was slower than the rest. Every case now takes the full time |
| Password reset, asking for the link | **Fixed** | 10 an hour per client address, 3 an hour per inbox | Messages already matched. A registered address made the answer wait for database writes; the lookup and the email now happen after the answer |
| Password reset, choosing the password | Passed | 10 an hour per client address | Takes a link, not an email. A made-up link and a spent one get one answer |
| Confirmation link, resend | Passed | 3 an hour per account, 6 a day per inbox | Signed in only, and only ever to the account's own address |
| Confirmation link, opening it | Passed | None: a link is 256 random bits and confirms nothing signed out | Signed out, a real and a made-up link go to the same sign-in page |
| Google and Apple sign-in, address the provider does not run | **Fixed** | 20 starts and, new, 20 callbacks per client address in 15 minutes | "Already has an account", "no account yet" and "admins use a password" told them apart. All three are now one message on one address, /sign-in?sso=unmatched |
| Google and Apple sign-in, mailbox the provider runs | Passed | As above | The provider has shown the person reads that inbox, so only its owner learns whether it has an account |
| Google and Apple sign-up, address the provider does not run | **Reported, not fixed** | As above | A new address is signed in, a taken one gets /sign-in?sso=unmatched. The same decision as the form |
| Invitations | None that take an email | Not applicable | "Invite a pro" is a public link to copy. Admins are made on the server |
| Waiting list | Passed | 5 an hour per client address | Not an account form, but it takes an email. Never looks at accounts |
| The admin's (Payload) own sign-in, reset and unlock | Passed | Not applicable: each refuses before looking anything up | The site's session replaces them |

## Open: sign-up

The page says "There is already an account with this email. Sign in instead." To answer both cases alike, sign-up has to stop signing people in at once: any answer that signs a new account in differs from the one a taken address can get, and so does letting the new password work straight away on the sign-in page. Both need:

1. **A product decision.** PRODUCT.md says of an unconfirmed account that "nothing is blocked yet". A neutral sign-up means an account can be used only after its emailed link is opened, which puts an inbox between a household and the booking it came to make. The same decision covers Google and Apple sign-up on an address they do not run.
2. **Email that arrives.** With no RESEND_API_KEY an email only reaches /admin/emails, so nobody could finish signing up. The key, MAIL_FROM on a verified domain and its DNS records are in deploy/README.md; whether the live server has them cannot be seen from the repository.

With both, the page would answer "Check your email" to everyone; a new address would get its confirmation link, and a registered one an email saying it already has an account and how to sign in or reset. Until then the limits above are what slows someone checking a list of addresses. The refusal sends nothing and changes nothing on the account. The one other message, "This address cannot be used for an account", names only Fixture's own published support address.

## Tests

`npm test` runs them (Node 22.15 or later), on the real actions and routes: `src/features/auth/account-privacy.test.ts` for every flow above and `src/cms/account-privacy.test.ts` for the admin's. The time checks interleave the cases and allow the medians to differ by half plus 10 ms. The tests named "KNOWN GAP (reported, not fixed)" hold the open behaviour; they fail when it changes, and should then become comparisons.

With the older-hash part of the sign-in fix and the reset fix each taken out, their tests failed. Not covered: statuses over a real connection for the form actions (the tests read the action's outcome, a state or a redirect), a real provider's answer, and how the new notice on /sign-in?sso=unmatched looks in a browser.
