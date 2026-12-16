---
description: "Connect Caitlyn to Microsoft Entra ID so your team signs in with work accounts and anyone removed in Microsoft loses access: one app for sign-in and sync."
pageType: guide
sinceVersion: 5000115000000
resources: []
integrations:
  - microsoft-entra-id
operations: []
productLinks:
  - https://docs.caitlyn.ai/admin/manage-sign-in-methods/ Set up sign-in with Microsoft, Google or Auth0
  - https://docs.caitlyn.ai/admin/microsoft-entra-provisioning/ Keep people in step with Microsoft Entra
  - https://docs.caitlyn.ai/admin/map-groups-to-roles/ Give directory groups their roles
---

# Set up Microsoft SSO

This guide walks your IT administrator through connecting Caitlyn to your organisation's Microsoft Entra ID (formerly Azure Active Directory), so your team signs in with their Microsoft work accounts. Caitlyn uses one app in your tenant for two jobs: signing people in, and keeping Caitlyn in step with your directory as people join, change groups and leave.

## What You'll Accomplish

By the end of this guide, you'll have:

- One Enterprise application called **Caitlyn** in your Microsoft tenant, which signs people in to Caitlyn
- The same app keeping Caitlyn up to date with your directory, so someone removed in Microsoft loses access to Caitlyn
- Two security groups (`Caitlyn_Admin` and `Caitlyn_Chat`) that decide who administers Caitlyn and who uses it
- A **Sign in with Microsoft** button on your Caitlyn login page
- A clear understanding of every Microsoft Graph permission Caitlyn asks for, and why

## Three Ways to Set It Up

A Caitlyn administrator adds Microsoft in **Settings → Sign-in Methods**. After choosing **Microsoft Entra ID**, they pick who creates the Caitlyn app:

| Option | Who does what | Read |
| --- | --- | --- |
| **Set it up for me** | A Microsoft administrator signs in once from Caitlyn and approves it. Caitlyn creates the app, its sign-in and its syncing in your tenant. Nothing is copied by hand. | [Let Caitlyn set it up](#let-caitlyn-set-it-up) |
| **I'll set it up myself** | A Microsoft administrator with a Caitlyn account follows the steps below in Entra, then enters the app's details in Caitlyn. | Steps 1 to 6 |
| **Ask my IT team** | The Caitlyn administrator sends you a message from Caitlyn. You follow Steps 1 to 4 and send the app's details back. | Steps 1 to 4, then [What to send back](#what-to-send-back) |

If a Caitlyn administrator sent you a message, it already holds this sign-in method's redirect URIs and, if syncing is wanted, the tenant URL. The secret token comes to you separately.

**Set it up for me** is offered where your Caitlyn workspace supports it. If the option is missing, use one of the other two.

## Who Should Set This Up

The Microsoft side is a task for someone with an administrator role in your Entra tenant:

- **Set it up for me**: a **Global Administrator**, **Privileged Role Administrator** or **Cloud Application Administrator**. Approving Caitlyn's setup for the whole organisation needs one of these roles.
- **Setting it up by hand**: an **Application Administrator** or **Cloud Application Administrator**, or higher. Creating an Enterprise application, turning on its provisioning and granting admin consent all need directory-level rights.

## Prerequisites

Before you begin, ensure you have:

- **Microsoft Entra admin access**: an account with one of the roles above.
- **Your Caitlyn domain**: the URL we have provisioned for you (e.g. `https://your-company.caitlyn.ai`). Contact us if you don't have it yet.
- **The redirect URIs, and the tenant URL if you are syncing**: from Caitlyn's setup page, or from the message your Caitlyn administrator sent you.

> **Note**: The Caitlyn app is **single-tenant**. Only members of your organisation's Entra ID directory can sign in through it. Nothing is exposed to other Microsoft tenants.

## Let Caitlyn Set It Up

With **Set it up for me**, the second step on Caitlyn's setup page is **Connect Microsoft**. It lists what Caitlyn asks Microsoft for, then offers **Sign in to Microsoft**.

1. Click **Sign in to Microsoft**. A Microsoft sign-in opens in a pop-up.
2. Sign in with your Microsoft administrator account.
3. Microsoft lists the permissions Caitlyn's setup asks for. Tick **Consent on behalf of your organization**, and click **Accept**.
4. The pop-up closes, and Caitlyn shows the account you signed in as and its tenant ID under **Check this is the right Microsoft tenant**. The app can't be moved to another tenant afterwards, so if this isn't your organisation's tenant, click **Sign in with a different account**.
5. Click **Create Caitlyn's app in this tenant**. Caitlyn creates the **Caitlyn** app in your tenant, sets up its sign-in, and saves its details. The step then says Caitlyn created its app in your tenant.
6. Under **Keep in sync with your directory**, search for the groups whose members should use Caitlyn, add each one, and click **Start syncing**. Include the group for the people who will manage Caitlyn. Caitlyn gives those groups to its app, turns on syncing and starts it. It sends you straight away with the groups you are in, so you can finish without waiting for everyone else.
7. Under **Choose who gets access**, pick which group gets each Caitlyn role, and click **Finish setup**.

### What Caitlyn's setup asks Microsoft for

The sign-in at step 1 is to Caitlyn's own setup app, which Microsoft shows as **Caitlyn Setup**. It uses your administrator sign-in only while you set up, and only for the work listed here:

| Permission | What it is used for |
| --- | --- |
| **`User.Read`** | The Caitlyn app's sign-in permission: signs a person in and reads their own name and email. |
| **`GroupMember.Read.All`** | The Caitlyn app's sign-in permission. Setup also uses it to list your groups, so you can choose from them. |
| **`offline_access`** | The Caitlyn app's sign-in permission: keeps people signed in without asking them every hour. |
| **`User.ReadBasic.All`** | The Caitlyn app's sign-in permission: lists names and emails, only for sharing a document with a named person. |
| **`Application.ReadWrite.All`** | Creates the Caitlyn app in your tenant and sets up its sign-in. |
| **`Synchronization.ReadWrite.All`** | Turns on syncing for that app and starts it. |
| **`AppRoleAssignment.ReadWrite.All`** | Gives that app the groups you choose. |
| **`DelegatedPermissionGrant.ReadWrite.All`** | Approves the Caitlyn app's four sign-in permissions for your organisation, so nobody else is asked. |

All of these are **delegated** permissions: Caitlyn acts as you, and can only do what your account could do in the Entra admin centre. Caitlyn keeps the sign-in encrypted. It is usable for about an hour, and the setup record that holds it is removed when setup finishes, or after 24 hours if setup is abandoned. Caitlyn has no access to your tenant through it after that.

What it leaves in your tenant is exactly what Steps 1, 2 and 4 below would: one Enterprise application called **Caitlyn**, its client secret, admin consent for the four sign-in permissions, and its provisioning turned on for the groups you chose. You can review or change any of it in the Entra admin centre. **Caitlyn Setup** also appears under **Enterprise applications**, because you approved it. Caitlyn removes the approval you gave it when setup finishes or syncing starts. If you abandon setup part way, you can delete **Caitlyn Setup** under **Enterprise applications**, which removes its access for good.

If Microsoft says your account can't make a change, sign in as a Global Administrator, or ask one to approve Caitlyn's setup for your organisation. To set the app up by hand instead, switch to **I'll set it up myself** or **Ask my IT team**.

## Step 1: Create the Caitlyn App

Create the app as a **non-gallery Enterprise application**. Microsoft only provisions people to apps created this way, so an app made under **App registrations → New registration** can sign people in but can never keep them in sync.

1. In the [Microsoft Entra admin centre](https://entra.microsoft.com/), go to **Entra ID → Enterprise applications**, then click **New application**.
2. Click **Create your own application**.
3. Name it **`Caitlyn`**, and choose **Integrate any other application you don't find in the gallery (Non-gallery)**.
4. Click **Create**.

Creating the Enterprise application also creates its app registration, with the same name. Its sign-in is set up there, in Step 2.

## Step 2: Set Up the App's Sign-in

Go to **Entra ID → App registrations → All applications**, and open **Caitlyn**.

### Redirect URIs

1. Open **Authentication**. The portal may label this page **Authentication (Preview)**.
2. On the **Redirect URI configuration** tab, click **Add Redirect URI**, then choose **Web** under **Web applications**.

![The Select a platform to add redirect URI panel with the Web option under Web applications](/images/sign-in/microsoft-redirect-platform.webp)

3. Paste each redirect URI from Caitlyn exactly as written. Use the copy buttons in Caitlyn, or copy them from the message, rather than retyping them. A redirect URI looks like this:

```text
https://your-company.caitlyn.ai/api/auth/callback/microsoftEntraId__<id>
```

4. Click **Configure**. On the older Authentication page, this button is **Save**. Leave **Implicit grant and hybrid flows** unticked: Caitlyn does not need it.

The redirect URI is now listed under the **Web** platform.

![The Redirect URI configuration tab listing the Caitlyn callback URL under the Web platform](/images/sign-in/microsoft-redirect-list.webp)

> **Note**: If your organisation uses more than one Caitlyn domain, for example staging and production, Caitlyn lists a redirect URI for each. Add every one to the same Web platform.

### Client secret

1. Open **Certificates & secrets**, then the **Client secrets** tab, and click **New client secret**.
2. Enter a **Description** (for example **`Caitlyn`**), choose an **Expires** period, and click **Add**.

![The Add a client secret panel with the description set to Caitlyn and an expiry of 730 days (24 months)](/images/sign-in/microsoft-client-secret-add.webp)

3. Copy the new secret's **Value** with the copy button beside it. Microsoft shows the value only once. Do not copy its **Secret ID**, which is a different value.

![The Client secrets tab listing the new secret, with the copy button beside its Value](/images/sign-in/microsoft-client-secret.webp)

> **Note**: Client secrets expire. Note the expiry date you chose, and enter it in Caitlyn's **Secret expires on** box when you enter the app's details (Step 5) or replace them. Caitlyn then shows a warning on the sign-in method from 30 days before that date, and emails the workspace's administrators 30 days and 7 days before it. Before it, create a new secret and enter it in Caitlyn with **Replace credentials** on the sign-in method's page. We recommend a 12- or 24-month expiry.

### Microsoft Graph permissions

This is the part most administrators rightly look at closely, so the next section explains each permission. In short, Caitlyn asks for four narrow delegated permissions: three for sign-in, staying signed in and group-based access, and a fourth for the picker used to share a document with named people.

1. Open **API permissions**, then **Add a permission**.

![The API permissions page, showing the Add a permission button above the configured Microsoft Graph permissions](/images/sign-in/microsoft-api-permissions.webp)

2. Choose **Microsoft Graph → Delegated permissions**.

> **Note**: Choose **Delegated permissions**, not **Application permissions**. Delegated permissions mean Caitlyn only ever acts _as the person who is signed in_, and only sees what that person can already see. Application permissions would let Caitlyn read your directory unattended, which Caitlyn does not do and does not ask for.

3. Tick these permissions. Microsoft Graph sorts them into groups, so they are in three places in the list. Expand each group, or type the name into the **Select permissions** search box.
   - **`offline_access`**, in **OpenId permissions**
   - **`User.Read`** and **`User.ReadBasic.All`**, in **User**
   - **`GroupMember.Read.All`**, in **GroupMember**

![The Request API permissions panel with Delegated permissions selected and offline_access ticked under OpenId permissions](/images/sign-in/microsoft-graph-permissions-openid.webp)

![The User group in the Request API permissions panel with User.Read and User.ReadBasic.All ticked](/images/sign-in/microsoft-graph-permissions-user.webp)

![The GroupMember group in the Request API permissions panel with GroupMember.Read.All ticked](/images/sign-in/microsoft-graph-permissions-groupmember.webp)

4. Click **Add permissions**. The four are now listed under **Configured permissions**, with `GroupMember.Read.All` marked **Not granted**.

![The Configured permissions table listing the four Microsoft Graph delegated permissions, with GroupMember.Read.All marked Not granted](/images/sign-in/microsoft-graph-permissions-added.webp)

5. Click **Grant admin consent for `{Your Organisation}`**, then **Yes**. Each permission now shows a green tick under **Status**.

![The Grant admin consent confirmation dialog with the Yes and No buttons](/images/sign-in/microsoft-graph-permissions-consent.webp)

### Directory and client IDs

Open the app's **Overview** page. Under **Essentials**, copy the **Directory (tenant) ID** and the **Application (client) ID** with the copy button beside each.

![The app registration Overview page with the copy button beside the Application (client) ID](/images/sign-in/microsoft-overview-client-id.webp)

## Why Caitlyn Asks for These Permissions

A fair question from any security-conscious administrator is: "Why do you need to read group memberships and list users? Isn't a `*.All` permission an overreach?" Here is exactly what Caitlyn does with each.

### Caitlyn only acts as the signed-in user

Every call Caitlyn makes to Microsoft Graph uses **delegated permissions**: it acts on behalf of the person who just signed in, using their token, and can only see what that person could already see. Caitlyn holds no app-only credential that reads your directory in the background. Syncing works the other way round: your directory sends its changes to Caitlyn, so Caitlyn never reads your directory to find them.

### The permissions in detail

| Permission                 | What Caitlyn does with it                                                                                                                                                                     | Required?                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **`User.Read`**            | Reads **the signed-in user's own** profile (their name and email).                                                                                                                            | **Required** for sign-in                    |
| **`offline_access`**       | Lets Caitlyn quietly refresh the sign-in session so your team isn't signed out every hour. It grants no directory access of its own.                                                          | **Required** for usable sessions            |
| **`GroupMember.Read.All`** | Reads **the signed-in user's own** group memberships, so we can map your security groups to a role inside Caitlyn, and lists group names so an admin can share a document with a named group. | **Required** for group-based access control |
| **`User.ReadBasic.All`**   | Lists basic profiles (name and email) in your directory **only** to fill a picker when an admin shares a specific document with a specific named person.                                      | **Required** for sharing with named people  |

### Why `GroupMember.Read.All` is on the list

Who can chat and who can administer is decided by reading _the signed-in person's own_ group memberships and matching them against `Caitlyn_Chat` and `Caitlyn_Admin` (Step 3). Microsoft only offers group-membership reads behind an admin-consent permission, and `GroupMember.Read.All` is the **least-privileged** one it provides: it reads group names and memberships, and nothing else in your directory.

Caitlyn deliberately does **not** ask for `User.Read.All` (full user profiles), `Group.Read.All` (full group objects) or `Directory.Read.All` (the entire directory: devices, applications, contacts and more). If someone suggests granting one of those instead, decline: they are supersets of what Caitlyn uses.

### Why `User.ReadBasic.All` is on the list

`User.ReadBasic.All` is used for one thing only: restricting an **individual document** to **specific named people**. Caitlyn asks for it with the other three, so the named-person picker works from the first day. It reads names and email addresses, and nothing else about a person.

You can change the granted permissions in the Entra admin centre at any time.

## Step 3: Choose the Caitlyn Groups

Caitlyn decides what each person can do from the security groups they belong to. Use existing groups, or create two:

| Group name      | Who to add                                          | What it grants               |
| --------------- | --------------------------------------------------- | ---------------------------- |
| `Caitlyn_Chat`  | Everyone who should be able to use Caitlyn chat     | Access to the chat interface |
| `Caitlyn_Admin` | People who manage Caitlyn settings, documents, etc. | Access to the admin area     |

If everyone in your organisation should use Caitlyn, you can skip `Caitlyn_Chat`: your Caitlyn administrator then leaves chat open to everyone who signs in.

To create a group:

1. In the [Microsoft Entra admin centre](https://entra.microsoft.com/), go to **Entra ID → Groups → All groups**, then **New group**.

![The All groups page in the Microsoft Entra admin centre with the New group button in the toolbar](/images/sign-in/microsoft-groups-list.webp)

2. Set **Group type** to **Security**, the **Group name** to `Caitlyn_Chat` or `Caitlyn_Admin`, and **Membership type** to **Assigned**.

![The New Group form with Group type set to Security, Group name set to Caitlyn_Chat and Membership type set to Assigned](/images/sign-in/microsoft-group-new.webp)

3. Add the members under **Members**, then click **Create**.

![The Members page of the Caitlyn_Chat group listing its direct members, with the Add members button in the toolbar](/images/sign-in/microsoft-group-members.webp)

> **Note**: Someone who needs admin access should be in **both** groups: admin access does not include chat access.

## Step 4: Keep Caitlyn in Sync

Syncing, which Microsoft calls **provisioning**, lets your directory tell Caitlyn when it assigns someone, changes their groups, or blocks or removes them. Without it, Caitlyn only learns about people when they sign in, and someone removed in Microsoft keeps using Caitlyn until their current session ends. Entra sends these changes over SCIM, an open standard for provisioning.

Skip this step only if your Caitlyn administrator chose to skip syncing. They can turn it on later from the sign-in method's page.

You need two values from Caitlyn: the **tenant URL**, ending in `/api/scim/v2`, and the **secret token**, starting `cait-scim-`. If your Caitlyn administrator sent you a message, the tenant URL is in it and the token comes separately. Caitlyn shows the token only once, so if it is lost your Caitlyn administrator makes a new one.

If you are setting this up yourself, do [Step 5](#step-5-enter-the-apps-details-in-caitlyn) first. Caitlyn makes the token once the app's details are saved, then shows both values on its setup page under **Keep in sync with your directory**.

1. In **Entra ID → Enterprise applications**, open **Caitlyn**, then **Provisioning**, and set the **Provisioning Mode** to **Automatic**.
2. Under **Admin Credentials**, paste the tenant URL and the secret token, and click **Test Connection**.
3. Under **Mappings**, open the user mappings. Edit the **externalId** mapping so its source attribute is **objectId**. Keep the other default mappings for users and groups.
4. Under **Users and groups**, click **Add user/group** and assign the groups from Step 3.
5. Back on **Provisioning**, set **Provisioning Status** to **On**, and click **Save**.

> **Important**: Item 3 matters. Caitlyn recognises each person by their Entra object ID, the same ID their sign-in carries. Entra's default mapping sends a person's mail nickname as `externalId`, which Caitlyn could never connect to the person who signs in, so Caitlyn refuses those people and Entra's provisioning log shows the refusal.

Turning provisioning on starts Microsoft's first full cycle straight away, but it can take from a few minutes to much longer to reach everyone in a large directory, and later cycles run about 40 minutes apart. To send one person straight away, use **Provision on demand** on the same page.

### What syncing changes in Caitlyn

| In Entra | In Caitlyn |
| --- | --- |
| Someone is assigned to the application | Caitlyn creates their account straight away, with their groups and so their roles. Their first sign-in opens that account. |
| Their group membership changes | Once Entra sends the change, their roles change from their next request, without them signing in again. |
| They are blocked, or unassigned | They are suspended: their sessions end, their API tokens stop working, and they cannot sign in. |
| They are unblocked, or assigned again | The suspension is lifted. A suspension someone made in Caitlyn is never lifted by the directory. |
| They are deleted | They are suspended, and their account is kept with its chats and history. |

A suspended person is listed under **Inactive** on **Settings → Users**, as **Removed in directory**. Someone already using Caitlyn before syncing was turned on is recognised from their earlier sign-ins, never by matching email addresses.

If anyone last signed in through this method before Caitlyn began recording each person's Entra object ID, Caitlyn holds back new accounts until they sign in again: it keeps who your directory sends, and connects each person at their first sign-in rather than creating their account straight away. Once they have signed in again, accounts are created straight away. The sign-in method's page says when this is happening.

Replacing the secret token, revoking an old one and turning syncing off are done in Caitlyn, from the sign-in method's page. **Provisioning People from Microsoft Entra** in Caitlyn's Help covers them.

## Step 5: Enter the App's Details in Caitlyn

If you are setting this up yourself, go back to Caitlyn's setup page. Under **Enter the app's details**, enter the **Directory (tenant) ID**, the **Client ID** (the Application (client) ID) and the **Client Secret** (the secret's Value), and click **Check and save**. Enter the secret's **Expires** date in **Secret expires on** too: Caitlyn saves it when you finish setup, and warns you from 30 days before it.

Caitlyn checks the three with Microsoft before saving anything, and says which one Microsoft refused if one is wrong. Once they are saved, the secret can only be replaced, never shown again.

### What to send back

If your Caitlyn administrator sent you a message, send them:

```text
Directory (tenant) ID  : <from the app's Overview page>
Client ID              : <Application (client) ID, from the same page>
Client Secret          : <the secret's Value, by a separate, secure channel>
Secret expires on      : <the Expires date shown beside the secret>
```

If they skipped syncing, also send the **Object ID** of each group from Step 3. Without syncing, Caitlyn can't list your groups, so they type the IDs in. Copy each from the group's **Overview** page.

![The Caitlyn_Chat group Overview page with the copy button beside the Object ID](/images/sign-in/microsoft-group-object-id.webp)

## Step 6: Choose Who Gets Access

The last step on Caitlyn's setup page maps each Caitlyn role to a group. With syncing on, it lists the groups your directory sends. Before the first push, click **Sign in with Microsoft** under **Don't wait for the first sync**, and Caitlyn lists your organisation's groups using your sign-in. Once your directory sends its groups, Caitlyn flags any mapped group it doesn't send, because that group's members won't be in Caitlyn.

Map `Caitlyn_Admin` to **Admin**, and `Caitlyn_Chat` to **Chat user**, or leave **Chat user** empty to open chat to everyone who signs in. Click **Finish setup**. The **Sign in with Microsoft** button appears on your login page within a minute.

**Managing Sign-in Methods** in Caitlyn's Help covers this page in full.

## If You Set Caitlyn Up With an App Registration

Earlier versions of this guide had you create the Caitlyn app under **App registrations → New registration**. That app signs people in correctly, but Microsoft will never provision people to it. To keep Caitlyn in sync, move the sign-in method onto a non-gallery Enterprise application:

1. Follow Steps 1 and 2 to create a new **Caitlyn** Enterprise application and set up its sign-in. Copy the redirect URIs from the sign-in method's page in Caitlyn: they are the same ones you registered on the old app.
2. In Caitlyn, open **Settings → Sign-in Methods**, choose the Microsoft method, click **Replace credentials**, enter the new app's Directory (tenant) ID, Client ID and Client Secret, and the new secret's expiry date in **Secret expires on**, and click **Save changes**. Sign-in switches to the new app straight away.
3. On the same page, turn on provisioning, and follow Step 4 with the new app.
4. Sign in through the new app to check it works, then delete the old app registration in Entra.

People keep their Caitlyn accounts and roles. Caitlyn recognises them by their Entra object ID, which is the same whichever app they sign in through, and role mappings name groups by Object ID too. If some of them last signed in before Caitlyn recorded their Entra object ID, syncing holds back new accounts until they sign in again (see [What syncing changes in Caitlyn](#what-syncing-changes-in-caitlyn)).

## Verify It Works

1. Open your Caitlyn domain in a private or incognito browser window.
2. Click the Microsoft sign-in button.
3. Sign in with a Microsoft work account that is a member of `Caitlyn_Admin`.
4. You should be returned to Caitlyn, signed in, and able to open **Settings**.

**It works when:**

- You land in Caitlyn, and a member of `Caitlyn_Admin` can open the admin area.
- With syncing on, the sign-in method's page reads **Your directory is keeping Caitlyn up to date**, with how many people and groups it has sent.
- Someone in neither group is signed in by Microsoft but has no access inside Caitlyn, which confirms group membership is the gate.

## Troubleshooting

### Issue: Entra won't turn on provisioning for the app

**Symptoms**: Under **Enterprise applications → Caitlyn → Provisioning**, Entra won't offer **Automatic** mode.

**Solutions**:

1. The app was created under **App registrations** rather than as a non-gallery Enterprise application. Follow [If You Set Caitlyn Up With an App Registration](#if-you-set-caitlyn-up-with-an-app-registration).

### Issue: "Your Microsoft account can't make this change"

**Symptoms**: **Set it up for me** stops with this message after you sign in.

**Solutions**:

1. Sign in again as a Global Administrator, or ask one to approve Caitlyn's setup for your organisation.
2. Or switch to **I'll set it up myself**, which needs only an Application Administrator.

### Issue: Caitlyn says Microsoft refused the details

**Symptoms**: **Check and save** fails, naming the tenant ID, client ID or client secret.

**Solutions**:

1. For the secret, check you copied its **Value**, not its **Secret ID**, and that it hasn't expired.
2. For the IDs, copy both again from the app's **Overview** page with the copy buttons.

### Issue: "AADSTS50020: User account from identity provider does not exist in tenant"

**Symptoms**: A person is turned away during sign-in with this error.

**Solutions**:

1. Confirm the person is a member of your tenant.
2. Confirm the sign-in method has the right Directory (tenant) ID. Caitlyn can't show the stored value, so if in doubt use **Replace credentials** and enter the full set again.

### Issue: Sign-in fails with redirect_uri_mismatch

**Symptoms**: Microsoft shows an error about the reply or redirect URL after you sign in. The error quotes a Caitlyn URL, so it reads like a Caitlyn fault.

**Solutions**:

1. In **App registrations → Caitlyn → Authentication**, confirm each redirect URI from Caitlyn is listed under the **Web** platform, character for character, including `https://` and the `microsoftEntraId__<id>` ending.
2. Check none was pasted with a trailing slash.

### Issue: Sign-in works but grants no access

**Symptoms**: People sign in and reach Caitlyn, but chat or the admin area is missing.

**Solutions**:

1. Confirm the person is in `Caitlyn_Chat` or `Caitlyn_Admin`.
2. With syncing on, confirm their group is assigned under **Users and groups** on the Caitlyn Enterprise application, and that the user mapping sends **objectId** as **externalId** (Step 4).
3. Without syncing, have them sign out and back in (**Log out of this account** when their profile menu lists more than one account): their groups are read at sign-in.
4. Confirm the group mapped to **Chat user** is the `Caitlyn_Chat` group. Afterwards, the mappings live in **Settings → Users → Manage Roles**, under the role chat users hold (usually **Guest**). **Managing Roles and Permissions** in Caitlyn's Help covers role and group bindings in full.

### Issue: The setup page keeps waiting for the first push

**Symptoms**: Caitlyn reads **Waiting for the first push from Microsoft** long after you turned syncing on.

**Solutions**:

1. The first full cycle can take a while in a large directory. Use **Provision on demand** to send one person now.
2. Confirm **Provisioning Status** is **On**, and that at least one group is assigned under **Users and groups**.
3. Check **Provisioning logs** on the Enterprise application for refused requests. A failed **Test Connection** usually means the tenant URL is wrong or the token was pasted incompletely. If the token was revoked, or syncing was turned off, your Caitlyn administrator makes a new one.

### Issue: Entra's provisioning log shows people refused

**Symptoms**: The log says "externalId is required and must be the user’s Microsoft Entra object id", or reports "Too many requests".

**Solutions**:

1. For the first, the user mapping still sends mail nickname as `externalId`. Map **objectId** to **externalId** (Step 4, item 3), then restart provisioning in Entra.
2. For the second, check whether the log also shows refused requests. Caitlyn answers "Too many requests" in two cases. One token may make up to 600 requests a minute, and Entra waits and tries again by itself, so nothing needs doing. But after 30 refused requests a minute from one address, Caitlyn also asks it to slow down, which is what a wrong or revoked token causes: check the tenant URL and token, and if the token was revoked, or syncing was turned off, your Caitlyn administrator makes a new one.

### Issue: Permissions or consent error at sign-in

**Symptoms**: People see a message that the app needs permissions an administrator must approve.

**Solutions**:

1. Under **API permissions**, confirm each permission shows a green tick from **Grant admin consent**.
2. Confirm the permissions are **Delegated**, not Application.

### Issue: Users are signed out after about an hour

**Symptoms**: Sessions drop roughly every hour and need signing in again.

**Solutions**:

1. Confirm `offline_access` is among the granted permissions. It is what lets Caitlyn refresh the session silently.

## What's next

- **Managing Sign-in Methods** in Caitlyn's Help: rename the sign-in button, replace an expiring client secret, or remove the method.
- **Provisioning People from Microsoft Entra** in Caitlyn's Help: what each push changes, replacing the secret token, and turning syncing off.
- [Sign-in options](/sign-in/options/): how Caitlyn handles sign-in, sessions and access across every provider.
- [Embed chat in five minutes](/embed/quick-start/): put the chat on your intranet once your people can sign in.
- [Google Workspace SSO](/sign-in/google-workspace/) and [Auth0 SSO](/sign-in/auth0/): the same setup for other providers.
