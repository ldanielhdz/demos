
/speckit-constitution 
Set principles for Automated Test Framework based on Playwright and Typescript. This will validate an external system (saleor) which is not managed in this project. 
This project validated Saleor web application and its backed GraphQL service.  
* Specs describe saleor features will be saved in /specs directory. 
* Use the latest NodeJS LTS version, along with the latest Playwright version.
* Use page objects locators and interactions. Pages to be saved in /pages directory. No raw selecteor in test files.
* Use shared fixtures for authenticated pages, GraphQL access, and test-data cleanup. These will be saved in /fixtures folder. 
* Store reusable authentication state in playwright/.auth/.
* Certification should include web page validation, validation via GraphQL and mock APIs. 
* Use GraphQL only for setup, persistence checks, and cleanup; do not duplicate the full customer CRUD suite through GraphQL.
* Generate test through the Playwright MCP planner/generator workflow, then execute durable tests through the Playwright CLI. Use Playwright healer to solve test design failures. 
* Use playwright describe() to group into test suites. Use beforeEach() afterEach() within a test suite if applicable. 
* Each test should be executed independently. No test should depend of previous. Test should have at least tag @acceptance or @regression. 
* Test framework should certify on chromium, edge and firefox. Chromium project should support network throttling to 3G only if set as parameter from playwright command line.
* Documentation describing framework will be saved in /docs document. 
* the test case ./tests/seed.spec.ts should not be deleted nor modified automatically. The case has the tag "@seed" to identify it. Update package.json with a similar "playwright test --grep-invert @seed " so this is not executed. Do not remove/exclude from playwright.config.ts since it is required by playwright agents (mcp, cli)


/speckit-specify
Define the specs for the test automation framework to validate Saleor platform.
1. Saleor Functionality 
* For now, this test framework will cover only Saleor Customer management. This includes: 
  - Create, read, Updated, delete (CRUD) operations on customers 
* Use Saleor customer management documentation available at https://docs.saleor.io/developer/users/customer-management 
* To explore and define functionality, connect to a running Saleor environment. Connectivity parameters are in the envirionment variables at .env file 
  - SALEOR_DASHBOARD_URL : Saleor environmentt
  - SALEOR_USERNAME : email to authenticate 
  - SALEOR_PASSWORD : password to authenticate 
  - SALEOR_GRAPHQL_URL : Saleor GraphQL endpoint
  - SALEOR_API_TOKEN : token to authenticate when using GraphQL 
* Use Playwright agents (planner, generator, healer) via MCP for initial exploration, CLI for further testing.
2. Automated test capabilities
* Framework should use Playwright capabilities to run @acceptance and @regression tests per browser type, report result and record failures for investigation. 
* Framework may not run more than 2 concurrent tests to avoid hitting limits in the Saleor user configuration. 
* Test suites should cover each Saleor Core component, listed in https://docs.saleor.io/developer. Because the intial scope is only Customer Management, consider a test suite for component "User" in general and a separate for "Customer Management". Apply the same principle on others.
* Ensure test do not require SALEOR_API_TOKEN to be a staff user nor have MANAGE_USERS permission.

/speckit-clarify
clarify and share findings, as well save in file ./clarify-todo.modified for future review. Still, ask in this chat to resolve it. 


/specikit-plan
Create a plan for the spec, using playwright with typescript, following the rules from @constitution


/speckit-tasks 
Create the tasks for the plan 


/speckit-implement implement following @tasks.md 


update README.md to describe the project and provide the instructions to run the test. Include a reference to test-framework.md
 to avoid duplicated information