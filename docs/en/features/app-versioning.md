# App Versioning

The application version follows SemVer with a `v` prefix, for example `v2.10.5`.

## Sources of the Version

- The Git tag is the repository's release identity.
- `APP_VERSION` is the runtime value shared to the frontend.
- `config/app.php` provides a fallback when the environment has not set a value.
- The version is shown in the dashboard sidebar and the POS navbar.

## Release Checklist

1. Decide the next SemVer version.
2. Update `APP_VERSION` in `.env.example` and in the deployment environment.
3. Update `CHANGELOG.md` and the public roadmap page.
4. Run the tests and the production build.
5. Create an annotated Git tag with the same value.
6. Make sure `APP_VERSION` matches the latest Git tag.

Current release: `v2.10.5`.
