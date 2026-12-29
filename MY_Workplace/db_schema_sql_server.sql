-- =====================================================================
-- HR Ticketing DB — SQL Server schema
-- Converted from MySQL 8.0 dump (hr_ticketing_db)
-- =====================================================================

IF DB_ID(N'hr_ticketing_db') IS NULL
BEGIN
    PRINT 'Creating database hr_ticketing_db...';
    EXEC('CREATE DATABASE [hr_ticketing_db]');
END
GO

USE [hr_ticketing_db];
GO

-- Drop tables if re-running (children first, respecting FKs)
IF OBJECT_ID('dbo.vw_hrdashboard', 'V') IS NOT NULL DROP VIEW dbo.vw_hrdashboard;
IF OBJECT_ID('dbo.vw_employeedashboard', 'V') IS NOT NULL DROP VIEW dbo.vw_employeedashboard;
GO
IF OBJECT_ID('dbo.workflowassignment', 'U') IS NOT NULL DROP TABLE dbo.workflowassignment;
IF OBJECT_ID('dbo.auditlog', 'U') IS NOT NULL DROP TABLE dbo.auditlog;
IF OBJECT_ID('dbo.notifications', 'U') IS NOT NULL DROP TABLE dbo.notifications;
IF OBJECT_ID('dbo.feedback', 'U') IS NOT NULL DROP TABLE dbo.feedback;
IF OBJECT_ID('dbo.escalations', 'U') IS NOT NULL DROP TABLE dbo.escalations;
IF OBJECT_ID('dbo.ticketattachments', 'U') IS NOT NULL DROP TABLE dbo.ticketattachments;
IF OBJECT_ID('dbo.tickethistory', 'U') IS NOT NULL DROP TABLE dbo.tickethistory;
IF OBJECT_ID('dbo.tickets', 'U') IS NOT NULL DROP TABLE dbo.tickets;
IF OBJECT_ID('dbo.faq', 'U') IS NOT NULL DROP TABLE dbo.faq;
IF OBJECT_ID('dbo.subcategories', 'U') IS NOT NULL DROP TABLE dbo.subcategories;
IF OBJECT_ID('dbo.ticketstatus', 'U') IS NOT NULL DROP TABLE dbo.ticketstatus;
IF OBJECT_ID('dbo.employees', 'U') IS NOT NULL DROP TABLE dbo.employees;
IF OBJECT_ID('dbo.priorities', 'U') IS NOT NULL DROP TABLE dbo.priorities;
IF OBJECT_ID('dbo.categories', 'U') IS NOT NULL DROP TABLE dbo.categories;
IF OBJECT_ID('dbo.roles', 'U') IS NOT NULL DROP TABLE dbo.roles;
IF OBJECT_ID('dbo.systemconfig', 'U') IS NOT NULL DROP TABLE dbo.systemconfig;
GO

-- =====================================================================
-- roles
-- =====================================================================
CREATE TABLE dbo.roles (
    RoleID   INT IDENTITY(1,1) NOT NULL,
    RoleName NVARCHAR(50) NOT NULL,
    CONSTRAINT PK_roles PRIMARY KEY (RoleID),
    CONSTRAINT UQ_roles_RoleName UNIQUE (RoleName)
);
GO

-- =====================================================================
-- priorities
-- =====================================================================
CREATE TABLE dbo.priorities (
    PriorityID          INT IDENTITY(1,1) NOT NULL,
    PriorityName        NVARCHAR(10) NULL,
    ResponseSLAHours     INT NOT NULL,
    ResolutionSLAHours   INT NOT NULL,
    CONSTRAINT PK_priorities PRIMARY KEY (PriorityID),
    CONSTRAINT UQ_priorities_PriorityName UNIQUE (PriorityName)
);
GO

-- =====================================================================
-- categories
-- =====================================================================
CREATE TABLE dbo.categories (
    CategoryID   INT IDENTITY(1,1) NOT NULL,
    CategoryName NVARCHAR(150) NOT NULL,
    IsActive     BIT NULL DEFAULT 1,
    CONSTRAINT PK_categories PRIMARY KEY (CategoryID),
    CONSTRAINT UQ_categories_CategoryName UNIQUE (CategoryName)
);
GO

-- =====================================================================
-- employees
-- =====================================================================
CREATE TABLE dbo.employees (
    EmployeeID     NVARCHAR(20) NOT NULL,
    EmployeeName   NVARCHAR(150) NOT NULL,
    Email          NVARCHAR(150) NULL,
    Mobile         NVARCHAR(20) NULL,
    RoleID         INT NULL,
    IsActive       BIT NULL DEFAULT 1,
    PasswordHash   NVARCHAR(255) NULL,
    CreatedDate    DATETIME NULL DEFAULT GETDATE(),
    UpdatedDate    DATETIME NULL DEFAULT GETDATE(),
    DepartmentName NVARCHAR(100) NULL,
    GradeCode      NVARCHAR(50) NULL,
    GradeTitle     NVARCHAR(100) NULL,
    CONSTRAINT PK_employees PRIMARY KEY (EmployeeID),
    CONSTRAINT FK_EmployeeRole FOREIGN KEY (RoleID) REFERENCES dbo.roles (RoleID)
);
GO
CREATE INDEX IDX_EmployeeRole ON dbo.employees (RoleID);
GO

-- =====================================================================
-- subcategories
-- =====================================================================
CREATE TABLE dbo.subcategories (
    SubCategoryID   INT IDENTITY(1,1) NOT NULL,
    CategoryID      INT NOT NULL,
    SubCategoryName NVARCHAR(200) NOT NULL,
    PriorityID      INT NOT NULL,
    IsActive        BIT NULL DEFAULT 1,
    CONSTRAINT PK_subcategories PRIMARY KEY (SubCategoryID),
    CONSTRAINT UQ_SubCategory UNIQUE (CategoryID, SubCategoryName),
    CONSTRAINT FK_SubCategory_Category FOREIGN KEY (CategoryID) REFERENCES dbo.categories (CategoryID),
    CONSTRAINT FK_SubCategory_Priority FOREIGN KEY (PriorityID) REFERENCES dbo.priorities (PriorityID)
);
GO
CREATE INDEX IDX_SubCategory_Priority ON dbo.subcategories (PriorityID);
GO

-- =====================================================================
-- ticketstatus
-- =====================================================================
CREATE TABLE dbo.ticketstatus (
    StatusID   INT IDENTITY(1,1) NOT NULL,
    StatusName NVARCHAR(50) NOT NULL,
    CONSTRAINT PK_ticketstatus PRIMARY KEY (StatusID),
    CONSTRAINT UQ_ticketstatus_StatusName UNIQUE (StatusName)
);
GO

-- =====================================================================
-- tickets
-- =====================================================================
CREATE TABLE dbo.tickets (
    TicketID             INT IDENTITY(1,1) NOT NULL,
    TicketNumber         NVARCHAR(30) NOT NULL,
    EmployeeID           NVARCHAR(20) NOT NULL,
    CategoryID           INT NOT NULL,
    SubCategoryID        INT NOT NULL,
    PriorityID           INT NOT NULL,
    Subject              NVARCHAR(250) NOT NULL,
    Description          NVARCHAR(MAX) NULL,
    Attachment           NVARCHAR(500) NULL,
    AssignedTo           NVARCHAR(20) NULL,
    StatusID             INT NOT NULL,
    FirstResponseDate    DATETIME NULL,
    ResponseDue          DATETIME NULL,
    ResolutionDue        DATETIME NULL,
    SLABreached          BIT NULL DEFAULT 0,
    CreatedDate          DATETIME NULL DEFAULT GETDATE(),
    UpdatedDate          DATETIME NULL DEFAULT GETDATE(),
    ResolvedDate         DATETIME NULL,
    ClosedDate           DATETIME NULL,
    CloseApproved        TINYINT NULL DEFAULT 0,
    CloseApprovalPending TINYINT NULL DEFAULT 0,
    SlaWarningSent       TINYINT NULL DEFAULT 0,
    CONSTRAINT PK_tickets PRIMARY KEY (TicketID),
    CONSTRAINT UQ_tickets_TicketNumber UNIQUE (TicketNumber),
    CONSTRAINT FK_Ticket_Employee FOREIGN KEY (EmployeeID) REFERENCES dbo.employees (EmployeeID),
    CONSTRAINT FK_Ticket_AssignedTo FOREIGN KEY (AssignedTo) REFERENCES dbo.employees (EmployeeID),
    CONSTRAINT FK_Ticket_Category FOREIGN KEY (CategoryID) REFERENCES dbo.categories (CategoryID),
    CONSTRAINT FK_Ticket_SubCategory FOREIGN KEY (SubCategoryID) REFERENCES dbo.subcategories (SubCategoryID),
    CONSTRAINT FK_Ticket_Priority FOREIGN KEY (PriorityID) REFERENCES dbo.priorities (PriorityID),
    CONSTRAINT FK_Ticket_Status FOREIGN KEY (StatusID) REFERENCES dbo.ticketstatus (StatusID)
);
GO
CREATE INDEX IDX_Ticket_Category ON dbo.tickets (CategoryID);
CREATE INDEX IDX_Ticket_SubCategory ON dbo.tickets (SubCategoryID);
CREATE INDEX IDX_Ticket_Priority ON dbo.tickets (PriorityID);
CREATE INDEX IDX_Ticket_Employee ON dbo.tickets (EmployeeID);
CREATE INDEX IDX_Ticket_Status ON dbo.tickets (StatusID);
CREATE INDEX IDX_Ticket_AssignedTo ON dbo.tickets (AssignedTo);
CREATE INDEX IDX_Ticket_CreatedDate ON dbo.tickets (CreatedDate);
CREATE INDEX IDX_Ticket_ResolutionDue ON dbo.tickets (ResolutionDue);
GO

-- =====================================================================
-- tickethistory
-- =====================================================================
CREATE TABLE dbo.tickethistory (
    HistoryID   INT IDENTITY(1,1) NOT NULL,
    TicketID    INT NOT NULL,
    OldStatus   INT NULL,
    NewStatus   INT NULL,
    ChangedBy   NVARCHAR(20) NULL,
    Remarks     NVARCHAR(MAX) NULL,
    ChangedDate DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_tickethistory PRIMARY KEY (HistoryID),
    CONSTRAINT FK_History_Ticket FOREIGN KEY (TicketID) REFERENCES dbo.tickets (TicketID),
    CONSTRAINT FK_History_OldStatus FOREIGN KEY (OldStatus) REFERENCES dbo.ticketstatus (StatusID),
    CONSTRAINT FK_History_NewStatus FOREIGN KEY (NewStatus) REFERENCES dbo.ticketstatus (StatusID)
);
GO
CREATE INDEX IDX_History_Ticket ON dbo.tickethistory (TicketID);
GO

-- =====================================================================
-- ticketattachments
-- =====================================================================
CREATE TABLE dbo.ticketattachments (
    AttachmentID  INT IDENTITY(1,1) NOT NULL,
    TicketID      INT NOT NULL,
    FileName      NVARCHAR(250) NULL,
    OriginalName  NVARCHAR(250) NULL,
    MimeType      NVARCHAR(120) NULL,
    FileSize      BIGINT NULL,
    FilePath      NVARCHAR(500) NULL,
    UploadedBy    NVARCHAR(20) NULL,
    UploadedDate  DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_ticketattachments PRIMARY KEY (AttachmentID),
    CONSTRAINT FK_Attachment_Ticket FOREIGN KEY (TicketID) REFERENCES dbo.tickets (TicketID),
    CONSTRAINT FK_Attachment_User FOREIGN KEY (UploadedBy) REFERENCES dbo.employees (EmployeeID)
);
GO
CREATE INDEX IDX_Attachment_Ticket ON dbo.ticketattachments (TicketID);
GO

-- =====================================================================
-- escalations
-- =====================================================================
CREATE TABLE dbo.escalations (
    EscalationID    INT IDENTITY(1,1) NOT NULL,
    TicketID        INT NOT NULL,
    EscalationLevel INT NULL,
    EscalatedTo     NVARCHAR(20) NULL,
    Reason          NVARCHAR(300) NULL,
    EscalationDate  DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_escalations PRIMARY KEY (EscalationID),
    CONSTRAINT FK_Escalation_Ticket FOREIGN KEY (TicketID) REFERENCES dbo.tickets (TicketID),
    CONSTRAINT FK_Escalation_User FOREIGN KEY (EscalatedTo) REFERENCES dbo.employees (EmployeeID)
);
GO
CREATE INDEX IDX_Escalation_Ticket ON dbo.escalations (TicketID);
GO

-- =====================================================================
-- feedback
-- =====================================================================
CREATE TABLE dbo.feedback (
    FeedbackID    INT IDENTITY(1,1) NOT NULL,
    TicketID      INT NOT NULL,
    Rating        INT NULL,
    Comments      NVARCHAR(MAX) NULL,
    SubmittedDate DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_feedback PRIMARY KEY (FeedbackID),
    CONSTRAINT UQ_feedback_TicketID UNIQUE (TicketID),
    CONSTRAINT FK_Feedback_Ticket FOREIGN KEY (TicketID) REFERENCES dbo.tickets (TicketID),
    CONSTRAINT CK_feedback_Rating CHECK (Rating BETWEEN 1 AND 5)
);
GO

-- =====================================================================
-- notifications
-- =====================================================================
CREATE TABLE dbo.notifications (
    NotificationID   INT IDENTITY(1,1) NOT NULL,
    TicketID         INT NULL,
    EmployeeID       NVARCHAR(20) NULL,
    NotificationType NVARCHAR(50) NULL,
    NotificationText NVARCHAR(MAX) NULL,
    Channel          NVARCHAR(30) NULL DEFAULT 'in_app',
    IsRead           BIT NULL DEFAULT 0,
    SentDate         DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_notifications PRIMARY KEY (NotificationID),
    CONSTRAINT FK_Notification_Ticket FOREIGN KEY (TicketID) REFERENCES dbo.tickets (TicketID),
    CONSTRAINT FK_Notification_Employee FOREIGN KEY (EmployeeID) REFERENCES dbo.employees (EmployeeID)
);
GO
CREATE INDEX IDX_Notification_Ticket ON dbo.notifications (TicketID);
CREATE INDEX IDX_Notification_User ON dbo.notifications (EmployeeID, IsRead);
GO

-- =====================================================================
-- auditlog
-- =====================================================================
CREATE TABLE dbo.auditlog (
    AuditID          INT IDENTITY(1,1) NOT NULL,
    UserID           NVARCHAR(20) NULL,
    ActionPerformed  NVARCHAR(250) NULL,
    TableName        NVARCHAR(100) NULL,
    RecordID         INT NULL,
    Details          NVARCHAR(MAX) NULL,  -- JSON stored as text (use ISJSON()/JSON_VALUE() as needed)
    ActionDate       DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_auditlog PRIMARY KEY (AuditID)
);
GO
CREATE INDEX IDX_Audit_User ON dbo.auditlog (UserID);
CREATE INDEX IDX_Audit_Date ON dbo.auditlog (ActionDate);
GO

-- =====================================================================
-- faq
-- =====================================================================
CREATE TABLE dbo.faq (
    FAQID      INT IDENTITY(1,1) NOT NULL,
    CategoryID INT NOT NULL,
    Question   NVARCHAR(500) NOT NULL,
    Answer     NVARCHAR(MAX) NULL,
    IsActive   BIT NULL DEFAULT 1,
    CONSTRAINT PK_faq PRIMARY KEY (FAQID),
    CONSTRAINT FK_FAQ_Category FOREIGN KEY (CategoryID) REFERENCES dbo.categories (CategoryID)
);
GO
CREATE INDEX IDX_FAQ_Category ON dbo.faq (CategoryID);
GO

-- =====================================================================
-- systemconfig
-- =====================================================================
CREATE TABLE dbo.systemconfig (
    ConfigKey   NVARCHAR(100) NOT NULL,
    ConfigValue NVARCHAR(500) NOT NULL,
    Description NVARCHAR(300) NULL,
    UpdatedDate DATETIME NULL DEFAULT GETDATE(),
    CONSTRAINT PK_systemconfig PRIMARY KEY (ConfigKey)
);
GO

-- =====================================================================
-- workflowassignment
-- =====================================================================
CREATE TABLE dbo.workflowassignment (
    WorkflowID            INT IDENTITY(1,1) NOT NULL,
    CategoryID            INT NOT NULL,
    SubCategoryID         INT NOT NULL,
    AssignedRoleID        INT NULL,
    AssignedEmployeeID    NVARCHAR(20) NULL,
    EscalationRoleID      INT NULL DEFAULT 3,
    IsApprovalRequired    BIT NULL DEFAULT 0,
    IsActive              BIT NULL DEFAULT 1,
    EscalationEmployeeID  NVARCHAR(20) NULL,
    EscalationRoleID2     INT NULL,
    EscalationEmployeeID2 NVARCHAR(20) NULL,
    CONSTRAINT PK_workflowassignment PRIMARY KEY (WorkflowID),
    CONSTRAINT UQ_Workflow UNIQUE (CategoryID, SubCategoryID),
    CONSTRAINT FK_Workflow_Category FOREIGN KEY (CategoryID) REFERENCES dbo.categories (CategoryID),
    CONSTRAINT FK_Workflow_SubCategory FOREIGN KEY (SubCategoryID) REFERENCES dbo.subcategories (SubCategoryID),
    CONSTRAINT FK_Workflow_Role FOREIGN KEY (AssignedRoleID) REFERENCES dbo.roles (RoleID),
    CONSTRAINT FK_Workflow_Employee FOREIGN KEY (AssignedEmployeeID) REFERENCES dbo.employees (EmployeeID),
    CONSTRAINT FK_Workflow_EscalationRole FOREIGN KEY (EscalationRoleID) REFERENCES dbo.roles (RoleID),
    CONSTRAINT FK_Workflow_EscalationEmployee FOREIGN KEY (EscalationEmployeeID) REFERENCES dbo.employees (EmployeeID),
    CONSTRAINT FK_Workflow_EscalationRole2 FOREIGN KEY (EscalationRoleID2) REFERENCES dbo.roles (RoleID),
    CONSTRAINT FK_Workflow_EscalationEmployee2 FOREIGN KEY (EscalationEmployeeID2) REFERENCES dbo.employees (EmployeeID)
);
GO
CREATE INDEX IDX_Workflow_SubCategory ON dbo.workflowassignment (SubCategoryID);
CREATE INDEX IDX_Workflow_Role ON dbo.workflowassignment (AssignedRoleID);
CREATE INDEX IDX_Workflow_EscalationRole ON dbo.workflowassignment (EscalationRoleID);
CREATE INDEX IDX_Workflow_Employee ON dbo.workflowassignment (AssignedEmployeeID);
CREATE INDEX IDX_Workflow_EscalationEmployee ON dbo.workflowassignment (EscalationEmployeeID);
CREATE INDEX IDX_Workflow_EscalationRole2 ON dbo.workflowassignment (EscalationRoleID2);
CREATE INDEX IDX_Workflow_EscalationEmployee2 ON dbo.workflowassignment (EscalationEmployeeID2);
GO

-- =====================================================================
-- Triggers to emulate MySQL's "ON UPDATE CURRENT_TIMESTAMP" behaviour
-- (MySQL auto-stamped these columns on every UPDATE; SQL Server needs
--  an explicit trigger to reproduce that.)
-- =====================================================================
CREATE TRIGGER trg_employees_UpdatedDate ON dbo.employees
AFTER UPDATE AS
BEGIN
    SET NOCOUNT ON;
    UPDATE e SET UpdatedDate = GETDATE()
    FROM dbo.employees e
    JOIN inserted i ON e.EmployeeID = i.EmployeeID;
END;
GO

CREATE TRIGGER trg_tickets_UpdatedDate ON dbo.tickets
AFTER UPDATE AS
BEGIN
    SET NOCOUNT ON;
    UPDATE t SET UpdatedDate = GETDATE()
    FROM dbo.tickets t
    JOIN inserted i ON t.TicketID = i.TicketID;
END;
GO

-- =====================================================================
-- Views
-- =====================================================================
CREATE VIEW dbo.vw_employeedashboard AS
SELECT
    t.EmployeeID,
    COUNT(*) AS TotalTickets,
    SUM(CASE WHEN t.StatusID = 1 THEN 1 ELSE 0 END) AS OpenTickets,
    SUM(CASE WHEN t.StatusID = 5 THEN 1 ELSE 0 END) AS ResolvedTickets,
    SUM(CASE WHEN t.StatusID = 6 THEN 1 ELSE 0 END) AS ClosedTickets
FROM dbo.tickets t
GROUP BY t.EmployeeID;
GO

CREATE VIEW dbo.vw_hrdashboard AS
SELECT
    t.TicketID,
    t.TicketNumber,
    e.EmployeeName,
    c.CategoryName,
    s.SubCategoryName,
    p.PriorityName,
    ts.StatusName,
    t.CreatedDate,
    t.AssignedTo,
    t.ResponseDue,
    t.ResolutionDue
FROM dbo.tickets t
JOIN dbo.employees e     ON t.EmployeeID = e.EmployeeID
JOIN dbo.categories c    ON t.CategoryID = c.CategoryID
JOIN dbo.subcategories s ON t.SubCategoryID = s.SubCategoryID
JOIN dbo.priorities p    ON t.PriorityID = p.PriorityID
JOIN dbo.ticketstatus ts ON t.StatusID = ts.StatusID;
GO

PRINT 'Schema created successfully.';
GO
-- =====================================================================
-- Data load script (auto-generated from MySQL dump)
-- =====================================================================
USE [hr_ticketing_db];
GO

-- ---------- roles (5 rows) ----------
SET IDENTITY_INSERT [dbo].[roles] ON;
GO
INSERT INTO [dbo].[roles] ([RoleID], [RoleName]) VALUES
(1, N'Employee'),
(2, N'HR Executive'),
(5, N'HR Head'),
(3, N'HR Manager'),
(6, N'Super Admin');
GO
SET IDENTITY_INSERT [dbo].[roles] OFF;
GO

-- ---------- priorities (4 rows) ----------
SET IDENTITY_INSERT [dbo].[priorities] ON;
GO
INSERT INTO [dbo].[priorities] ([PriorityID], [PriorityName], [ResponseSLAHours], [ResolutionSLAHours]) VALUES
(1, N'P1', 1, 2),
(2, N'P2', 4, 24),
(3, N'P3', 8, 72),
(4, N'P4', 24, 120);
GO
SET IDENTITY_INSERT [dbo].[priorities] OFF;
GO

-- ---------- categories (9 rows) ----------
SET IDENTITY_INSERT [dbo].[categories] ON;
GO
INSERT INTO [dbo].[categories] ([CategoryID], [CategoryName], [IsActive]) VALUES
(1, N'Payroll', 1),
(2, N'Leave & Attendance', 1),
(3, N'Recruitment & Onboarding', 1),
(4, N'Employee Relations', 1),
(5, N'Benefits & Insurance', 1),
(6, N'Learning & Development', 1),
(7, N'IT-HR Coordination', 1),
(8, N'HR Administration', 1),
(9, N'Compliance', 1);
GO
SET IDENTITY_INSERT [dbo].[categories] OFF;
GO

-- ---------- employees (22 rows) ----------
INSERT INTO [dbo].[employees] ([EmployeeID], [EmployeeName], [Email], [Mobile], [RoleID], [IsActive], [PasswordHash], [CreatedDate], [UpdatedDate], [DepartmentName], [GradeCode], [GradeTitle]) VALUES
(N'1', N'ABC', N'vvd@lloyds.in', NULL, 5, 1, N'$2b$10$qcGIfJJPFu.Ah3Yplcu/Mu.yhO4Y0zqZFNJGvSBwSSqhxjfHk/Pbu', N'2026-07-07 11:00:22', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'2', N'AAA', N'vvd@lloyds.in', NULL, 3, 1, N'$2b$10$F6sXB0MCBo5Pyy5/sgAgYu.h2O49vUIRVvNPhhbyttD5iJ0bC2KCu', N'2026-07-07 11:09:32', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'2002180', N'Prakash Khamankar', N'pmkhamankar@lloyds.in', NULL, 1, 1, NULL, N'2026-07-14 09:39:58', N'2026-07-14 09:39:58', N'Information Technology', NULL, NULL),
(N'2002521', N'Pratik Gaurkar', N'par@lloyds.in', NULL, 1, 1, NULL, N'2026-07-14 10:18:21', N'2026-07-14 10:18:21', N'Unit Head Office', NULL, NULL),
(N'2002529', N'Kaushik Ghosh', N'ktghosh@lloyds.in', NULL, 5, 1, N'$2b$10$YU9X.nRNA1G0fPJIcmpHxuWkOUXjEJ52hbLAjD//.0EDRwfaFUY2e', N'2026-07-11 14:50:16', N'2026-07-11 14:50:16', N'HR', NULL, NULL),
(N'3', N'ABB', N'vvd@lloyds.in', NULL, 3, 1, N'$2b$10$F6sXB0MCBo5Pyy5/sgAgYu.h2O49vUIRVvNPhhbyttD5iJ0bC2KCu', N'2026-07-07 11:10:39', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'4', N'ACB', N'vvd@lloyds.in', NULL, 3, 1, N'$2b$10$F6sXB0MCBo5Pyy5/sgAgYu.h2O49vUIRVvNPhhbyttD5iJ0bC2KCu', N'2026-07-07 11:21:07', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'5', N'A1A', N'vvd@lloyds.in', NULL, 2, 1, N'$2b$10$fkrFAbbW0UJfakJP.0iA0ORfXE5bPMky.Z0vpS73C67X98QVD35Ce', N'2026-07-07 11:12:04', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'6', N'A1B', N'vvd@lloyds.in', NULL, 2, 1, N'$2b$10$fkrFAbbW0UJfakJP.0iA0ORfXE5bPMky.Z0vpS73C67X98QVD35Ce', N'2026-07-07 11:22:13', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'7', N'A1C', N'vvd@lloyds.in', NULL, 2, 1, N'$2b$10$fkrFAbbW0UJfakJP.0iA0ORfXE5bPMky.Z0vpS73C67X98QVD35Ce', N'2026-07-07 11:23:56', N'2026-07-07 12:55:56', N'HR', NULL, NULL),
(N'71002125', N'VIVEK DEORAO DERKAR', N'vvd@lloyds.in', N'7888293516', 1, 1, N'$2b$10$PEqyT8GkD3FDLti09LXx8.IUsmL0L1WAE0RqAWLFLS5DUPAMs1DwC', N'2026-07-07 10:15:24', N'2026-07-17 10:49:58', N'Support Service', N'G8', N'Intern / Trainee'),
(N'71002761', N'Ajinkya Pramod Nagture', N'ajn@lloyds.in', NULL, 1, 1, NULL, N'2026-07-08 15:07:31', N'2026-07-13 11:48:48', N'Information Technology', NULL, NULL),
(N'71003801', N'Susanta Kumar Mishra', N'sukm@lloyds.in', NULL, 1, 1, NULL, N'2026-07-13 12:27:47', N'2026-07-13 12:27:47', N'Information Technology', NULL, NULL),
(N'71005239', N'AdityaPratap Singh Baghel', N'agl@lloyds.in', N'7470862028', 1, 1, NULL, N'2026-07-11 09:48:31', N'2026-07-11 09:48:31', N'Information Technology', N'F4', N'Junior Executive - Engineer / Officer'),
(N'71005839', N'Shritesh Vinayak Bucche', N'shrb@lloyds.in', NULL, 1, 1, NULL, N'2026-07-13 14:12:03', N'2026-07-13 14:12:03', N'Support Service', NULL, NULL),
(N'71006137', N'Abhisekkumar Tiwari', N'abti@lloyds.in', NULL, 1, 1, NULL, N'2026-07-13 14:33:47', N'2026-07-13 14:33:47', N'Plant Admin', NULL, NULL),
(N'71007595', N'Amarjeet Choudhury', N'acy@lloyds.in', NULL, 1, 1, NULL, N'2026-07-13 16:23:07', N'2026-07-13 16:23:07', N'Information Technology', NULL, NULL),
(N'NEW_HREXEC01', N'New HR Executive', N'new.executive@lmel.com', NULL, 2, 1, N'$2b$10$Ct6vTfzD5Qs8nIGC60rUMuB6hx12jaRIzLztpIW9vZ0pY/jv3Bh.S', N'2026-07-11 10:00:12', N'2026-07-11 10:00:12', N'HR', NULL, N'HR Executive'),
(N'NEW_HRHEAD01', N'New HR Head', N'new.head@lmel.com', NULL, 5, 1, N'$2b$10$Ct6vTfzD5Qs8nIGC60rUMuB6hx12jaRIzLztpIW9vZ0pY/jv3Bh.S', N'2026-07-11 10:00:12', N'2026-07-11 10:00:12', N'HR', NULL, N'HR Head'),
(N'NEW_HRMGR01', N'New HR Manager', N'new.manager@lmel.com', NULL, 3, 1, N'$2b$10$Ct6vTfzD5Qs8nIGC60rUMuB6hx12jaRIzLztpIW9vZ0pY/jv3Bh.S', N'2026-07-11 10:00:12', N'2026-07-11 10:00:12', N'HR', NULL, N'HR Manager'),
(N'NEW_SADMIN01', N'New Super Admin', N'new.superadmin@lmel.com', NULL, 6, 1, N'$2b$10$Ct6vTfzD5Qs8nIGC60rUMuB6hx12jaRIzLztpIW9vZ0pY/jv3Bh.S', N'2026-07-11 10:00:12', N'2026-07-11 10:00:12', N'IT', NULL, N'Super Admin'),
(N'SADMIN01', N'Super Admin', N'superadmin@lmel.com', NULL, 6, 1, N'$2b$10$/ONHquC8U5jKf/JtEdjUTOYFjDCUm2yaa4uWMZHokzFevusLK9ggS', N'2026-07-06 09:23:32', N'2026-07-07 12:48:17', NULL, NULL, NULL);
GO

-- ---------- subcategories (56 rows) ----------
SET IDENTITY_INSERT [dbo].[subcategories] ON;
GO
INSERT INTO [dbo].[subcategories] ([SubCategoryID], [CategoryID], [SubCategoryName], [PriorityID], [IsActive]) VALUES
(1, 1, N'Salary Not Credited', 1, 1),
(2, 1, N'Incorrect Salary', 2, 1),
(3, 1, N'Payslip Request', 4, 1),
(4, 1, N'Tax (TDS) Queries', 3, 1),
(5, 1, N'Full & Final Settlement', 2, 1),
(6, 1, N'Bonus/Incentive Query', 3, 1),
(7, 1, N'Reimbursement Claims', 3, 1),
(8, 2, N'Leave Application Issue', 3, 1),
(9, 2, N'Leave Balance Mismatch', 2, 1),
(10, 2, N'Attendance Correction', 2, 1),
(11, 2, N'Shift Allocation Issue', 2, 1),
(12, 2, N'Holiday Working Credit', 3, 1),
(13, 2, N'Comp-off Request', 3, 1),
(14, 2, N'Relocation Leave', 3, 1),
(15, 2, N'OD/Half Day', 3, 1),
(16, 2, N'Shift Working', 3, 1),
(17, 3, N'Joining Formalities', 3, 1),
(18, 3, N'Medical Insurance Card', 2, 1),
(19, 3, N'Portal Access', 3, 1),
(20, 3, N'IT Accessories', 3, 1),
(21, 3, N'JD Not Assigned', 2, 1),
(22, 3, N'KRA Not Assigned', 4, 1),
(23, 4, N'Workplace Harassment', 1, 1),
(24, 4, N'Misconduct Complaint', 1, 1),
(25, 4, N'Supervisor Issue', 2, 1),
(26, 4, N'Policy Violation', 2, 1),
(27, 4, N'Disciplinary Action Query', 3, 1),
(28, 4, N'General Grievance', 2, 1),
(29, 5, N'Relocation Claim', 2, 1),
(30, 5, N'Travel Claim Issue', 2, 1),
(31, 5, N'PF Withdrawal', 3, 1),
(32, 5, N'ESIC Query', 3, 1),
(33, 5, N'Perquisite Query', 3, 1),
(34, 5, N'Benefit Policy Clarification', 4, 1),
(35, 5, N'Flexi Benefit', 2, 1),
(36, 5, N'ESOP', 2, 1),
(37, 6, N'Training Nomination', 4, 1),
(38, 6, N'Training Schedule', 4, 1),
(39, 6, N'Certification Issue', 3, 1),
(40, 6, N'LMS Access', 2, 1),
(41, 6, N'Skill Development Request', 4, 1),
(42, 7, N'HRMS Access Issue', 1, 1),
(43, 7, N'Email ID Creation', 2, 1),
(44, 7, N'System Access Request', 2, 1),
(45, 7, N'Password Reset', 2, 1),
(46, 7, N'Biometric Issue', 2, 1),
(47, 8, N'ID Card Issue', 3, 1),
(48, 8, N'Address Change', 4, 1),
(49, 8, N'Bank Detail Update', 2, 1),
(50, 8, N'Document Request', 4, 1),
(51, 8, N'Personal Data Correction', 2, 1),
(52, 9, N'POSH Complaint', 1, 1),
(53, 9, N'SA8000 Complaint', 1, 1),
(54, 9, N'Safety Concern', 1, 1),
(55, 9, N'Whistleblower Complaint', 1, 1),
(56, 9, N'Code Of Conduct Violation', 1, 1);
GO
SET IDENTITY_INSERT [dbo].[subcategories] OFF;
GO

-- ---------- ticketstatus (7 rows) ----------
SET IDENTITY_INSERT [dbo].[ticketstatus] ON;
GO
INSERT INTO [dbo].[ticketstatus] ([StatusID], [StatusName]) VALUES
(2, N'Assigned'),
(6, N'Closed'),
(3, N'In Progress'),
(4, N'On Hold'),
(1, N'Open'),
(7, N'Reopened'),
(5, N'Resolved');
GO
SET IDENTITY_INSERT [dbo].[ticketstatus] OFF;
GO

-- ---------- tickets (45 rows) ----------
SET IDENTITY_INSERT [dbo].[tickets] ON;
GO
INSERT INTO [dbo].[tickets] ([TicketID], [TicketNumber], [EmployeeID], [CategoryID], [SubCategoryID], [PriorityID], [Subject], [Description], [Attachment], [AssignedTo], [StatusID], [FirstResponseDate], [ResponseDue], [ResolutionDue], [SLABreached], [CreatedDate], [UpdatedDate], [ResolvedDate], [ClosedDate], [CloseApproved], [CloseApprovalPending], [SlaWarningSent]) VALUES
(1, N'HR-2026-000001', N'71002125', 9, 52, 1, N'qqqqqqwertyuiop', N'qwertyuio', NULL, N'5', 7, N'2026-07-07 11:42:25', N'2026-07-07 13:38:16', N'2026-07-07 19:38:16', 1, N'2026-07-07 11:38:16', N'2026-07-07 23:00:00', NULL, NULL, 0, 1, 0),
(2, N'HR-2026-000002', N'71002125', 9, 52, 1, N'qqq', N'www', NULL, N'5', 6, NULL, N'2026-07-07 13:58:41', N'2026-07-07 19:58:41', 0, N'2026-07-07 11:58:40', N'2026-07-07 11:59:41', NULL, N'2026-07-07 11:59:41', 1, 0, 0),
(3, N'HR-2026-000003', N'71002125', 9, 52, 1, N'escation check', N'jjjj', NULL, N'5', 2, NULL, N'2026-07-07 13:11:02', N'2026-07-07 14:11:02', 1, N'2026-07-07 12:11:01', N'2026-07-07 14:30:00', NULL, NULL, 0, 0, 1),
(4, N'HR-2026-000004', N'71002125', 4, 28, 2, N'jhbihi', N'jhbbubub', NULL, N'5', 2, NULL, N'2026-07-07 18:47:20', N'2026-07-08 14:47:20', 1, N'2026-07-07 14:47:19', N'2026-07-08 15:00:00', NULL, NULL, 0, 0, 1),
(5, N'HR-2026-000005', N'71002125', 4, 28, 2, N'jhbihi', N'jhbbubub', NULL, N'5', 2, NULL, N'2026-07-07 18:47:27', N'2026-07-08 14:47:27', 1, N'2026-07-07 14:47:27', N'2026-07-08 15:00:00', NULL, NULL, 0, 0, 1),
(6, N'HR-2026-000006', N'71002125', 9, 56, 1, N'uythdfgh', N'jihgyufd', NULL, N'5', 2, NULL, N'2026-07-07 15:48:10', N'2026-07-07 16:48:10', 1, N'2026-07-07 14:48:09', N'2026-07-07 23:00:00', NULL, NULL, 0, 0, 1),
(7, N'HR-2026-000007', N'71002125', 7, 43, 2, N'lihkgfd', N'mkjhvg', NULL, N'5', 2, NULL, N'2026-07-07 18:48:42', N'2026-07-08 14:48:42', 1, N'2026-07-07 14:48:41', N'2026-07-08 15:00:00', NULL, NULL, 0, 0, 1),
(8, N'HR-2026-000008', N'71002125', 8, 50, 4, N'lkjhgf', N'lkjhgh', NULL, N'5', 2, NULL, N'2026-07-08 14:49:28', N'2026-07-12 14:49:28', 1, N'2026-07-07 14:49:27', N'2026-07-12 15:00:00', NULL, NULL, 0, 0, 1),
(9, N'HR-2026-000009', N'71002125', 6, 37, 4, N'ljkjhgf', N'kjhg', NULL, N'5', 2, NULL, N'2026-07-08 14:49:57', N'2026-07-12 14:49:57', 1, N'2026-07-07 14:49:56', N'2026-07-12 15:00:00', NULL, NULL, 0, 0, 1),
(10, N'HR-2026-000010', N'71002125', 2, 15, 3, N'lkjhgf', N'ljjhgf', NULL, N'5', 2, NULL, N'2026-07-07 22:50:22', N'2026-07-10 14:50:22', 1, N'2026-07-07 14:50:21', N'2026-07-10 15:00:00', NULL, NULL, 0, 0, 1),
(11, N'HR-2026-000011', N'71002125', 2, 15, 3, N'lkjhgf', N'ljjhgf', NULL, N'5', 2, NULL, N'2026-07-07 22:50:27', N'2026-07-10 14:50:27', 1, N'2026-07-07 14:50:26', N'2026-07-10 15:00:00', NULL, NULL, 0, 0, 1),
(12, N'HR-2026-000012', N'71002125', 1, 2, 2, N'lkjhgf', N'lkjhgfg', NULL, N'5', 2, NULL, N'2026-07-07 18:50:58', N'2026-07-08 14:50:58', 1, N'2026-07-07 14:50:57', N'2026-07-08 15:00:00', NULL, NULL, 0, 0, 1),
(13, N'HR-2026-000013', N'71002125', 1, 2, 2, N'lkjhgf', N'lkjhgfg', NULL, N'5', 2, NULL, N'2026-07-07 18:51:03', N'2026-07-08 14:51:03', 1, N'2026-07-07 14:51:02', N'2026-07-08 15:00:00', NULL, NULL, 0, 0, 1),
(14, N'HR-2026-000014', N'71002125', 3, 22, 4, N'lkjjhgf', N'ljkgf', NULL, N'5', 2, NULL, N'2026-07-08 14:51:36', N'2026-07-12 14:51:36', 1, N'2026-07-07 14:51:35', N'2026-07-12 15:00:00', NULL, NULL, 0, 0, 1),
(15, N'HR-2026-000015', N'71002125', 8, 49, 2, N'szdfghjk', N'fdgfch', NULL, N'5', 2, NULL, N'2026-07-08 04:14:24', N'2026-07-09 00:14:24', 1, N'2026-07-08 00:14:24', N'2026-07-09 00:15:00', NULL, NULL, 0, 0, 1),
(16, N'HR-2026-000016', N'71002125', 9, 52, 1, N'dsfghjk', N'dfghj', NULL, N'5', 2, NULL, N'2026-07-08 01:21:07', N'2026-07-08 02:21:07', 1, N'2026-07-08 00:21:07', N'2026-07-08 09:15:00', NULL, NULL, 0, 0, 0),
(17, N'HR-2026-000017', N'71002125', 5, 36, 2, N'dzsfghjk', N'fdxgchj', NULL, N'5', 2, NULL, N'2026-07-08 13:45:05', N'2026-07-09 09:45:05', 1, N'2026-07-08 09:45:05', N'2026-07-09 10:00:00', NULL, NULL, 0, 0, 1),
(18, N'HR-2026-000018', N'71002125', 9, 53, 1, N'fdsghjk', N'retfyg', NULL, N'5', 2, NULL, N'2026-07-08 11:24:25', N'2026-07-08 12:24:25', 1, N'2026-07-08 10:24:24', N'2026-07-08 12:45:00', NULL, NULL, 0, 0, 1),
(19, N'HR-2026-000019', N'71002125', 5, 33, 3, N'kjfhg', N'jhhgjfhdg', NULL, N'5', 2, NULL, N'2026-07-08 22:12:39', N'2026-07-11 14:12:39', 1, N'2026-07-08 14:12:39', N'2026-07-11 14:15:00', NULL, NULL, 0, 0, 1),
(20, N'HR-2026-000020', N'71002125', 4, 28, 2, N'ewt', N'erte', NULL, N'5', 2, NULL, N'2026-07-08 18:33:42', N'2026-07-09 14:33:42', 1, N'2026-07-08 14:33:41', N'2026-07-09 14:45:00', NULL, NULL, 0, 0, 1),
(21, N'HR-2026-000021', N'71002125', 7, 43, 2, N'kjfhgjhh', N'sdfghjk', NULL, N'5', 2, NULL, N'2026-07-08 18:46:13', N'2026-07-09 14:46:13', 1, N'2026-07-08 14:46:12', N'2026-07-09 15:00:00', NULL, NULL, 0, 0, 1),
(22, N'HR-2026-000022', N'71002125', 1, 7, 3, N'gfhjk', N'fgjhk', NULL, N'5', 2, NULL, N'2026-07-08 22:51:45', N'2026-07-11 14:51:45', 1, N'2026-07-08 14:51:45', N'2026-07-11 15:00:00', NULL, NULL, 0, 0, 1),
(23, N'HR-2026-000023', N'71002125', 5, 34, 4, N'kljhgfd', N'mnbvc', NULL, N'5', 2, NULL, N'2026-07-09 15:02:13', N'2026-07-13 15:02:13', 1, N'2026-07-08 15:02:12', N'2026-07-13 15:15:00', NULL, NULL, 0, 0, 1),
(24, N'HR-2026-000024', N'71002761', 4, 24, 1, N'ewt', N'wfjwhbfjewbj', NULL, N'5', 2, NULL, N'2026-07-08 16:07:52', N'2026-07-08 17:07:52', 1, N'2026-07-08 15:07:51', N'2026-07-08 17:15:00', NULL, NULL, 0, 0, 1),
(25, N'HR-2026-000025', N'71002125', 7, 42, 1, N'whvdjwhbj2', N'wejhefbwbwbk', NULL, N'5', 2, NULL, N'2026-07-08 16:17:25', N'2026-07-08 17:17:25', 1, N'2026-07-08 15:17:25', N'2026-07-08 17:30:00', NULL, NULL, 0, 0, 1),
(26, N'HR-2026-000026', N'71002125', 5, 32, 3, N'sdfghjk', N'jghk', NULL, N'5', 2, NULL, N'2026-07-09 06:04:47', N'2026-07-11 22:04:47', 1, N'2026-07-08 22:04:46', N'2026-07-11 22:15:00', NULL, NULL, 0, 0, 1),
(27, N'HR-2026-000027', N'71002125', 9, 52, 1, N'446', N'4546', NULL, N'5', 2, NULL, N'2026-07-08 23:20:43', N'2026-07-09 00:20:43', 1, N'2026-07-08 22:20:42', N'2026-07-09 00:30:00', NULL, NULL, 0, 0, 1),
(28, N'HR-2026-000028', N'71002125', 5, 32, 3, N'54545', N'544564', NULL, N'5', 2, NULL, N'2026-07-09 06:24:57', N'2026-07-11 22:24:57', 1, N'2026-07-08 22:24:57', N'2026-07-11 22:30:00', NULL, NULL, 0, 0, 1),
(29, N'HR-2026-000029', N'71002125', 9, 53, 1, N'tyu', N'gj', NULL, N'5', 2, NULL, N'2026-07-08 23:40:06', N'2026-07-09 00:40:06', 1, N'2026-07-08 22:40:05', N'2026-07-09 00:45:00', NULL, NULL, 0, 0, 1),
(30, N'HR-2026-000030', N'71002125', 9, 53, 1, N'rtghj', N'iu', NULL, N'5', 2, NULL, N'2026-07-08 23:45:59', N'2026-07-09 00:45:59', 1, N'2026-07-08 22:45:59', N'2026-07-09 01:00:00', NULL, NULL, 0, 0, 1),
(31, N'HR-2026-000031', N'71002125', 8, 50, 4, N'jhj', N'hbbhjjbh', NULL, N'5', 2, NULL, N'2026-07-09 22:53:13', N'2026-07-13 22:53:13', 1, N'2026-07-08 22:53:12', N'2026-07-13 23:00:00', NULL, NULL, 0, 0, 1),
(32, N'HR-2026-000032', N'71002125', 6, 41, 4, N'rthjjjjjtttt', N'tgy', NULL, N'5', 2, NULL, N'2026-07-09 23:01:38', N'2026-07-13 23:01:38', 1, N'2026-07-08 23:01:37', N'2026-07-13 23:15:00', NULL, NULL, 0, 0, 1),
(33, N'HR-2026-000033', N'71002125', 5, 36, 2, N'ghghvhj', N'gvhvjbhjbhhbjhjv', NULL, N'5', 2, NULL, N'2026-07-09 03:31:50', N'2026-07-09 23:31:50', 1, N'2026-07-08 23:31:50', N'2026-07-09 23:45:00', NULL, NULL, 0, 0, 1),
(34, N'HR-2026-000034', N'71002125', 7, 42, 1, N'hjfdshg', N'djhvjhvdj', NULL, N'5', 6, NULL, N'2026-07-09 11:21:50', N'2026-07-09 12:21:50', 0, N'2026-07-09 10:21:50', N'2026-07-11 12:00:00', N'2026-07-09 10:59:35', N'2026-07-11 12:00:00', 0, 0, 0),
(35, N'HR-2026-000035', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:38:17', N'2026-07-15 10:38:17', 1, N'2026-07-10 10:38:16', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(36, N'HR-2026-000036', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:38:29', N'2026-07-15 10:38:29', 1, N'2026-07-10 10:38:28', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(37, N'HR-2026-000037', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:39:54', N'2026-07-15 10:39:54', 1, N'2026-07-10 10:39:54', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(38, N'HR-2026-000038', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:40:41', N'2026-07-15 10:40:41', 1, N'2026-07-10 10:40:41', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(39, N'HR-2026-000039', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:40:53', N'2026-07-15 10:40:53', 1, N'2026-07-10 10:40:52', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(40, N'HR-2026-000040', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:43:30', N'2026-07-15 10:43:30', 1, N'2026-07-10 10:43:29', N'2026-07-15 10:45:00', NULL, NULL, 0, 0, 1),
(41, N'HR-2026-000041', N'71002125', 5, 34, 4, N'qwert', N'zxcvbnm', NULL, N'5', 2, NULL, N'2026-07-11 10:47:55', N'2026-07-15 10:47:55', 1, N'2026-07-10 10:47:54', N'2026-07-15 11:00:00', NULL, NULL, 0, 0, 1),
(42, N'HR-2026-000042', N'71002125', 5, 32, 3, N'qwertyuiop', N'zxcvbnm', NULL, N'5', 5, N'2026-07-10 12:47:40', N'2026-07-10 20:46:34', N'2026-07-13 12:46:34', 1, N'2026-07-10 12:46:34', N'2026-07-17 16:13:33', N'2026-07-17 16:13:33', NULL, 0, 0, 1),
(43, N'HR-2026-000043', N'71005239', 4, 28, 2, N'vdghg', N'ahjsjasjsjh', NULL, N'5', 2, NULL, N'2026-07-11 13:50:59', N'2026-07-12 09:50:59', 1, N'2026-07-11 09:50:58', N'2026-07-12 10:00:00', NULL, NULL, 0, 0, 1),
(44, N'HR-2026-000044', N'71002125', 5, 34, 4, N'rhewiuh', N'etheij', NULL, N'5', 2, NULL, N'2026-07-12 11:04:07', N'2026-07-16 11:04:07', 1, N'2026-07-11 11:04:07', N'2026-07-16 15:15:00', NULL, NULL, 0, 0, 1),
(45, N'HR-2026-000045', N'71003801', 1, 4, 3, N'NPS', N'NPS Amount is not credited to my PRAN account.', NULL, N'5', 2, NULL, N'2026-07-13 20:36:23', N'2026-07-16 12:36:23', 1, N'2026-07-13 12:36:23', N'2026-07-16 15:15:00', NULL, NULL, 0, 0, 0);
GO
SET IDENTITY_INSERT [dbo].[tickets] OFF;
GO

-- ---------- tickethistory (57 rows) ----------
SET IDENTITY_INSERT [dbo].[tickethistory] ON;
GO
INSERT INTO [dbo].[tickethistory] ([HistoryID], [TicketID], [OldStatus], [NewStatus], [ChangedBy], [Remarks], [ChangedDate]) VALUES
(1, 1, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 11:38:16'),
(2, 1, 2, 3, N'5', N'in progessssssssssssssss', N'2026-07-07 11:42:25'),
(3, 1, 3, 4, N'5', N'holddddd', N'2026-07-07 11:44:15'),
(4, 1, 4, 5, N'5', N'resolveddddddddddddddd', N'2026-07-07 11:45:14'),
(5, 1, 5, 7, N'71002125', N'Reopened by employee', N'2026-07-07 11:46:41'),
(6, 1, NULL, NULL, N'5', N'closeddddddd', N'2026-07-07 11:50:06'),
(7, 2, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 11:58:40'),
(8, 2, NULL, NULL, N'5', N'already closed', N'2026-07-07 11:59:21'),
(9, 2, 2, 6, N'Email Link', N'Ticket directly closed and approved via email link.', N'2026-07-07 11:59:41'),
(10, 3, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 12:11:01'),
(11, 4, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:47:19'),
(12, 5, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:47:27'),
(13, 6, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:48:09'),
(14, 7, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:48:41'),
(15, 8, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:49:27'),
(16, 9, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:49:56'),
(17, 10, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:50:21'),
(18, 11, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:50:26'),
(19, 12, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:50:57'),
(20, 13, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:51:02'),
(21, 14, NULL, 2, N'71002125', N'Ticket created', N'2026-07-07 14:51:35'),
(22, 15, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 00:14:24'),
(23, 16, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 00:21:07'),
(24, 17, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 09:45:05'),
(25, 18, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 10:24:24'),
(26, 19, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 14:12:39'),
(27, 20, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 14:33:41'),
(28, 21, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 14:46:12'),
(29, 22, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 14:51:45'),
(30, 23, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 15:02:12'),
(31, 24, NULL, 2, N'71002761', N'Ticket created', N'2026-07-08 15:07:51'),
(32, 25, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 15:17:25'),
(33, 26, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:04:46'),
(34, 27, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:20:42'),
(35, 28, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:24:57'),
(36, 29, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:40:05'),
(37, 30, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:45:59'),
(38, 31, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 22:53:12'),
(39, 32, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 23:01:37'),
(40, 33, NULL, 2, N'71002125', N'Ticket created', N'2026-07-08 23:31:50'),
(41, 34, NULL, 2, N'71002125', N'Ticket created', N'2026-07-09 10:21:50'),
(42, 34, 2, 5, N'5', N'ytddh', N'2026-07-09 10:59:35'),
(43, 35, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:38:16'),
(44, 36, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:38:28'),
(45, 37, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:39:54'),
(46, 38, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:40:41'),
(47, 39, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:40:52'),
(48, 40, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:43:29'),
(49, 41, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 10:47:54'),
(50, 42, NULL, 2, N'71002125', N'Ticket created', N'2026-07-10 12:46:34'),
(51, 42, 2, 3, N'5', N'dfjbdsjfbdsj', N'2026-07-10 12:47:40'),
(52, 43, NULL, 2, N'71005239', N'Ticket created', N'2026-07-11 09:50:58'),
(53, 44, NULL, 2, N'71002125', N'Ticket created', N'2026-07-11 11:04:07'),
(54, 34, 5, 6, N'SYSTEM', N'Auto-closed after 2 days in Resolved status', N'2026-07-11 12:00:00'),
(55, 34, 6, 6, N'SYSTEM', N'Auto-closed after 2 days in Resolved status', N'2026-07-11 12:00:00'),
(56, 45, NULL, 2, N'71003801', N'Ticket created', N'2026-07-13 12:36:23'),
(57, 42, 3, 5, N'5', N'', N'2026-07-17 16:13:33');
GO
SET IDENTITY_INSERT [dbo].[tickethistory] OFF;
GO

-- ---------- ticketattachments (5 rows) ----------
SET IDENTITY_INSERT [dbo].[ticketattachments] ON;
GO
INSERT INTO [dbo].[ticketattachments] ([AttachmentID], [TicketID], [FileName], [OriginalName], [MimeType], [FileSize], [FilePath], [UploadedBy], [UploadedDate]) VALUES
(1, 1, N'1783404500573-952514388.pdf', N'hr-ticket-report (1).pdf', N'application/pdf', 3384, N'C:\Users\Vivek Derker\Downloads\HR (2)\HR (3)\HR\backend\uploads\tickets\1783404500573-952514388.pdf', N'71002125', N'2026-07-07 11:38:20'),
(2, 18, N'1783486473851-187268268.pdf', N'hr-ticket-report.pdf', N'application/pdf', 1426, N'C:\Users\Vivek Derker\Downloads\HR (2)\HR (3)\HR\backend\uploads\tickets\1783486473851-187268268.pdf', N'71002125', N'2026-07-08 10:24:33'),
(3, 41, N'1783660679460-825342938.pdf', N'hr-ticket-report.pdf', N'application/pdf', 1426, N'C:\projects\MY_Workplace\backend\uploads\tickets\1783660679460-825342938.pdf', N'71002125', N'2026-07-10 10:47:59'),
(4, 42, N'1783667799500-594585579.pdf', N'hr-ticket-report (2).pdf', N'application/pdf', 5059, N'C:\projects\MY_Workplace\backend\uploads\tickets\1783667799500-594585579.pdf', N'71002125', N'2026-07-10 12:46:39'),
(5, 44, N'1783748051885-966603176.pdf', N'hr-ticket-report (2).pdf', N'application/pdf', 5059, N'C:\projects\MY_Workplace\backend\uploads\tickets\1783748051885-966603176.pdf', N'71002125', N'2026-07-11 11:04:11');
GO
SET IDENTITY_INSERT [dbo].[ticketattachments] OFF;
GO

-- ---------- escalations (5 rows) ----------
SET IDENTITY_INSERT [dbo].[escalations] ON;
GO
INSERT INTO [dbo].[escalations] ([EscalationID], [TicketID], [EscalationLevel], [EscalatedTo], [Reason], [EscalationDate]) VALUES
(1, 3, 1, N'2', N'Resolution SLA breached (Level 1)', N'2026-07-07 14:30:00'),
(2, 1, 1, N'2', N'Resolution SLA breached (Level 1)', N'2026-07-07 23:00:00'),
(3, 1, 1, N'2', N'Resolution SLA breached (Level 1)', N'2026-07-07 23:00:00'),
(4, 16, 1, N'2', N'Resolution SLA breached (Level 1)', N'2026-07-08 09:15:01'),
(5, 27, 1, N'2', N'Resolution SLA breached (Level 1)', N'2026-07-09 00:30:00');
GO
SET IDENTITY_INSERT [dbo].[escalations] OFF;
GO

-- ---------- feedback (1 rows) ----------
SET IDENTITY_INSERT [dbo].[feedback] ON;
GO
INSERT INTO [dbo].[feedback] ([FeedbackID], [TicketID], [Rating], [Comments], [SubmittedDate]) VALUES
(1, 2, 5, N'', N'2026-07-07 12:01:18');
GO
SET IDENTITY_INSERT [dbo].[feedback] OFF;
GO

-- ---------- notifications (248 rows) ----------
SET IDENTITY_INSERT [dbo].[notifications] ON;
GO
INSERT INTO [dbo].[notifications] ([NotificationID], [TicketID], [EmployeeID], [NotificationType], [NotificationText], [Channel], [IsRead], [SentDate]) VALUES
(1, 1, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000001 has been created.', N'in_app', 1, N'2026-07-07 11:38:16'),
(2, 1, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000001 has been assigned to you.', N'in_app', 1, N'2026-07-07 11:38:16'),
(3, 1, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to In Progress.', N'in_app', 1, N'2026-07-07 11:42:25'),
(4, 1, N'5', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to In Progress.', N'in_app', 1, N'2026-07-07 11:42:25'),
(5, 1, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to On Hold.', N'in_app', 1, N'2026-07-07 11:44:15'),
(6, 1, N'5', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to On Hold.', N'in_app', 1, N'2026-07-07 11:44:15'),
(7, 1, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to Resolved.', N'in_app', 1, N'2026-07-07 11:45:14'),
(8, 1, N'5', N'STATUS_CHANGED', N'Ticket HR-2026-000001 status changed to Resolved.', N'in_app', 1, N'2026-07-07 11:45:14'),
(9, 1, N'71002125', N'TICKET_REOPENED', N'Ticket HR-2026-000001 has been reopened. Remarks: Reopened by employee', N'in_app', 1, N'2026-07-07 11:46:41'),
(10, 1, N'5', N'TICKET_REOPENED', N'Ticket HR-2026-000001 has been reopened. Remarks: Reopened by employee', N'in_app', 1, N'2026-07-07 11:46:41'),
(11, 1, N'1', N'CLOSE_APPROVAL_REQUEST', N'User 5 has requested direct closure approval for Ticket HR-2026-000001. Remarks: closeddddddd', N'in_app', 1, N'2026-07-07 11:50:06'),
(12, 2, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000002 has been created.', N'in_app', 1, N'2026-07-07 11:58:40'),
(13, 2, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000002 has been assigned to you.', N'in_app', 1, N'2026-07-07 11:58:40'),
(14, 2, N'1', N'CLOSE_APPROVAL_REQUEST', N'User 5 has requested direct closure approval for Ticket HR-2026-000002. Remarks: already closed', N'in_app', 1, N'2026-07-07 11:59:21'),
(15, 2, N'71002125', N'TICKET_CLOSED', N'Ticket HR-2026-000002 has been approved and closed via direct email approval.', N'in_app', 1, N'2026-07-07 11:59:41'),
(16, 2, N'5', N'TICKET_CLOSED', N'Ticket HR-2026-000002 has been approved and closed via direct email approval.', N'in_app', 1, N'2026-07-07 11:59:46'),
(17, 3, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000003 has been created.', N'in_app', 1, N'2026-07-07 12:11:01'),
(18, 3, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000003 has been assigned to you.', N'in_app', 1, N'2026-07-07 12:11:01'),
(19, 3, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000003 is approaching resolution SLA.', N'in_app', 1, N'2026-07-07 14:00:00'),
(20, 3, N'5', N'SLA_WARNING', N'Ticket HR-2026-000003 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-07 14:00:00'),
(21, 3, N'71002125', N'SLA_BREACH', N'Ticket HR-2026-000003 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 14:30:00'),
(22, 3, N'2', N'SLA_BREACH', N'Ticket HR-2026-000003 has breached resolution SLA. It is now escalated (Level 1) to you.', N'in_app', 0, N'2026-07-07 14:30:00'),
(23, 3, N'5', N'SLA_BREACH', N'Ticket HR-2026-000003 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 14:30:00'),
(24, 4, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000004 has been created.', N'in_app', 1, N'2026-07-07 14:47:19'),
(25, 4, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000004 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:47:19'),
(26, 5, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000005 has been created.', N'in_app', 1, N'2026-07-07 14:47:27'),
(27, 5, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000005 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:47:27'),
(28, 6, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000006 has been created.', N'in_app', 1, N'2026-07-07 14:48:09'),
(29, 6, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000006 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:48:09'),
(30, 7, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000007 has been created.', N'in_app', 1, N'2026-07-07 14:48:41'),
(31, 7, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000007 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:48:41'),
(32, 8, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000008 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:49:27'),
(33, 8, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000008 has been created.', N'in_app', 1, N'2026-07-07 14:49:27'),
(34, 9, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000009 has been created.', N'in_app', 1, N'2026-07-07 14:49:56'),
(35, 9, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000009 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:49:56'),
(36, 10, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000010 has been created.', N'in_app', 1, N'2026-07-07 14:50:21'),
(37, 10, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000010 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:50:21'),
(38, 11, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000011 has been created.', N'in_app', 1, N'2026-07-07 14:50:26'),
(39, 11, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000011 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:50:26'),
(40, 12, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000012 has been created.', N'in_app', 1, N'2026-07-07 14:50:57'),
(41, 12, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000012 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:50:57'),
(42, 13, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000013 has been created.', N'in_app', 1, N'2026-07-07 14:51:02'),
(43, 13, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000013 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:51:02'),
(44, 14, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000014 has been created.', N'in_app', 1, N'2026-07-07 14:51:35'),
(45, 14, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000014 has been assigned to you.', N'in_app', 1, N'2026-07-07 14:51:35'),
(46, 6, N'5', N'SLA_WARNING', N'Ticket HR-2026-000006 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-07 16:00:00'),
(47, 6, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000006 is approaching resolution SLA.', N'in_app', 1, N'2026-07-07 16:00:00'),
(48, 6, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000006 is approaching resolution SLA.', N'in_app', 1, N'2026-07-07 16:00:00'),
(49, 6, N'5', N'SLA_WARNING', N'Ticket HR-2026-000006 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-07 16:00:00'),
(50, 1, N'71002125', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 23:00:00'),
(51, 1, N'2', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It is now escalated (Level 1) to you.', N'in_app', 0, N'2026-07-07 23:00:00'),
(52, 1, N'5', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 23:00:00'),
(53, 1, N'71002125', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 23:00:00'),
(54, 1, N'2', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It is now escalated (Level 1) to you.', N'in_app', 0, N'2026-07-07 23:00:00'),
(55, 1, N'5', N'SLA_BREACH', N'Ticket HR-2026-000001 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-07 23:00:00'),
(56, 15, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000015 has been created.', N'in_app', 1, N'2026-07-08 00:14:24'),
(57, 15, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000015 has been assigned to you.', N'in_app', 1, N'2026-07-08 00:14:24'),
(58, 16, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000016 has been created.', N'in_app', 1, N'2026-07-08 00:21:07'),
(59, 16, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000016 has been assigned to you.', N'in_app', 1, N'2026-07-08 00:21:07'),
(60, 16, N'71002125', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-08 09:15:01'),
(61, 16, N'5', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-08 09:15:01'),
(62, 16, N'2', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It is now escalated (Level 1) to you.', N'in_app', 0, N'2026-07-08 09:15:01'),
(63, 16, N'7', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-08 09:15:01'),
(64, 16, N'6', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-08 09:15:01'),
(65, 16, N'3', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-08 09:15:01'),
(66, 16, N'4', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-08 09:15:01'),
(67, 16, N'1', N'SLA_BREACH', N'Ticket HR-2026-000016 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-08 09:15:01'),
(68, 17, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000017 has been created.', N'in_app', 1, N'2026-07-08 09:45:05'),
(69, 17, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000017 has been assigned to you.', N'in_app', 1, N'2026-07-08 09:45:05'),
(70, 18, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000018 has been created.', N'in_app', 1, N'2026-07-08 10:24:24'),
(71, 18, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000018 has been assigned to you.', N'in_app', 1, N'2026-07-08 10:24:24'),
(72, 18, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000018 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 11:30:00'),
(73, 18, N'5', N'SLA_WARNING', N'Ticket HR-2026-000018 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 11:30:00'),
(74, 4, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000004 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:00'),
(75, 4, N'5', N'SLA_WARNING', N'Ticket HR-2026-000004 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:00'),
(76, 4, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000004 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:00'),
(77, 4, N'5', N'SLA_WARNING', N'Ticket HR-2026-000004 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:00'),
(78, 5, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000005 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:04'),
(79, 5, N'5', N'SLA_WARNING', N'Ticket HR-2026-000005 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:04'),
(80, 5, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000005 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:05'),
(81, 5, N'5', N'SLA_WARNING', N'Ticket HR-2026-000005 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:05'),
(82, 7, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000007 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:07'),
(83, 7, N'5', N'SLA_WARNING', N'Ticket HR-2026-000007 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:07'),
(84, 7, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000007 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:10'),
(85, 7, N'5', N'SLA_WARNING', N'Ticket HR-2026-000007 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:10'),
(86, 12, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000012 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:12'),
(87, 12, N'5', N'SLA_WARNING', N'Ticket HR-2026-000012 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:12'),
(88, 12, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000012 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:14'),
(89, 12, N'5', N'SLA_WARNING', N'Ticket HR-2026-000012 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:14'),
(90, 13, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000013 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:15'),
(91, 13, N'5', N'SLA_WARNING', N'Ticket HR-2026-000013 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:15'),
(92, 13, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000013 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 14:00:17'),
(93, 13, N'5', N'SLA_WARNING', N'Ticket HR-2026-000013 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 14:00:17'),
(94, 19, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000019 has been created.', N'in_app', 1, N'2026-07-08 14:12:39'),
(95, 19, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000019 has been assigned to you.', N'in_app', 1, N'2026-07-08 14:12:39'),
(96, 20, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000020 has been created.', N'in_app', 1, N'2026-07-08 14:33:41'),
(97, 20, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000020 has been assigned to you.', N'in_app', 1, N'2026-07-08 14:33:41'),
(98, 21, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000021 has been assigned to you.', N'in_app', 1, N'2026-07-08 14:46:12'),
(99, 21, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000021 has been created.', N'in_app', 1, N'2026-07-08 14:46:12'),
(100, 22, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000022 has been created.', N'in_app', 1, N'2026-07-08 14:51:45'),
(101, 22, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000022 has been assigned to you.', N'in_app', 1, N'2026-07-08 14:51:45'),
(102, 23, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000023 has been created.', N'in_app', 1, N'2026-07-08 15:02:12'),
(103, 23, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000023 has been assigned to you.', N'in_app', 1, N'2026-07-08 15:02:12'),
(104, 24, N'71002761', N'TICKET_CREATED', N'Ticket HR-2026-000024 has been created.', N'in_app', 0, N'2026-07-08 15:07:51'),
(105, 24, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000024 has been assigned to you.', N'in_app', 1, N'2026-07-08 15:07:51'),
(106, 25, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000025 has been created.', N'in_app', 1, N'2026-07-08 15:17:25'),
(107, 25, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000025 has been assigned to you.', N'in_app', 1, N'2026-07-08 15:17:25'),
(108, 24, N'71002761', N'SLA_WARNING', N'Ticket HR-2026-000024 is approaching resolution SLA.', N'in_app', 0, N'2026-07-08 16:15:00'),
(109, 24, N'5', N'SLA_WARNING', N'Ticket HR-2026-000024 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 16:15:00'),
(110, 24, N'71002761', N'SLA_WARNING', N'Ticket HR-2026-000024 is approaching resolution SLA.', N'in_app', 0, N'2026-07-08 16:15:00'),
(111, 24, N'5', N'SLA_WARNING', N'Ticket HR-2026-000024 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 16:15:00'),
(112, 25, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000025 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 16:30:00'),
(113, 25, N'5', N'SLA_WARNING', N'Ticket HR-2026-000025 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 16:30:00'),
(114, 25, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000025 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 16:30:00'),
(115, 25, N'5', N'SLA_WARNING', N'Ticket HR-2026-000025 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 16:30:00'),
(116, 26, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000026 has been created.', N'in_app', 1, N'2026-07-08 22:04:46'),
(117, 26, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000026 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:04:46'),
(118, 27, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000027 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:20:42'),
(119, 27, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000027 has been created.', N'in_app', 1, N'2026-07-08 22:20:42'),
(120, 28, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000028 has been created.', N'in_app', 1, N'2026-07-08 22:24:57'),
(121, 28, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000028 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:24:57'),
(122, 29, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000029 has been created.', N'in_app', 1, N'2026-07-08 22:40:05'),
(123, 29, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000029 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:40:05'),
(124, 30, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000030 has been created.', N'in_app', 1, N'2026-07-08 22:45:59'),
(125, 30, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000030 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:45:59'),
(126, 31, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000031 has been created.', N'in_app', 1, N'2026-07-08 22:53:13'),
(127, 31, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000031 has been assigned to you.', N'in_app', 1, N'2026-07-08 22:53:13'),
(128, 32, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000032 has been assigned to you.', N'in_app', 1, N'2026-07-08 23:01:37'),
(129, 32, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000032 has been created.', N'in_app', 1, N'2026-07-08 23:01:37'),
(130, 15, N'5', N'SLA_WARNING', N'Ticket HR-2026-000015 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 23:15:00'),
(131, 15, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000015 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 23:15:00'),
(132, 15, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000015 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 23:15:00'),
(133, 15, N'5', N'SLA_WARNING', N'Ticket HR-2026-000015 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 23:15:00'),
(134, 27, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000027 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 23:30:00'),
(135, 27, N'5', N'SLA_WARNING', N'Ticket HR-2026-000027 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 23:30:00'),
(136, 33, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000033 has been created.', N'in_app', 1, N'2026-07-08 23:31:50'),
(137, 33, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000033 has been assigned to you.', N'in_app', 1, N'2026-07-08 23:31:50'),
(138, 29, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000029 is approaching resolution SLA.', N'in_app', 1, N'2026-07-08 23:45:00'),
(139, 29, N'5', N'SLA_WARNING', N'Ticket HR-2026-000029 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-08 23:45:00'),
(140, 30, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000030 is approaching resolution SLA.', N'in_app', 1, N'2026-07-09 00:00:00'),
(141, 30, N'5', N'SLA_WARNING', N'Ticket HR-2026-000030 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-09 00:00:00'),
(142, 27, N'71002125', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-09 00:30:00'),
(143, 27, N'5', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-09 00:30:00'),
(144, 27, N'6', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-09 00:30:00'),
(145, 27, N'7', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-09 00:30:00'),
(146, 27, N'3', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-09 00:30:00'),
(147, 27, N'4', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 0, N'2026-07-09 00:30:00'),
(148, 27, N'1', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It has been escalated (Level 1) to AAA.', N'in_app', 1, N'2026-07-09 00:30:00'),
(149, 27, N'2', N'SLA_BREACH', N'Ticket HR-2026-000027 has breached resolution SLA. It is now escalated (Level 1) to you.', N'in_app', 0, N'2026-07-09 00:30:00'),
(150, 17, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000017 is approaching resolution SLA.', N'in_app', 1, N'2026-07-09 09:00:00'),
(151, 17, N'5', N'SLA_WARNING', N'Ticket HR-2026-000017 is approaching resolution SLA. Please take immediate action.', N'in_app', 1, N'2026-07-09 09:00:00'),
(152, 34, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000034 has been created.', N'in_app', 1, N'2026-07-09 10:21:50'),
(153, 34, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000034 has been assigned to you.', N'in_app', 1, N'2026-07-09 10:21:50'),
(154, 34, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000034 status changed to Resolved.', N'in_app', 1, N'2026-07-09 10:59:35'),
(155, 20, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000020 is approaching resolution SLA.', N'in_app', 1, N'2026-07-09 13:45:00'),
(156, 20, N'5', N'SLA_WARNING', N'Ticket HR-2026-000020 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-09 13:45:00'),
(157, 21, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000021 is approaching resolution SLA.', N'in_app', 1, N'2026-07-09 14:00:00'),
(158, 21, N'5', N'SLA_WARNING', N'Ticket HR-2026-000021 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-09 14:00:00'),
(159, 33, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000033 is approaching resolution SLA.', N'in_app', 1, N'2026-07-09 22:45:00'),
(160, 33, N'5', N'SLA_WARNING', N'Ticket HR-2026-000033 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-09 22:45:00'),
(161, 35, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000035 has been created.', N'in_app', 1, N'2026-07-10 10:38:16'),
(162, 35, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000035 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:38:16'),
(163, 36, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000036 has been created.', N'in_app', 1, N'2026-07-10 10:38:28'),
(164, 36, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000036 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:38:28'),
(165, 37, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000037 has been created.', N'in_app', 1, N'2026-07-10 10:39:54'),
(166, 37, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000037 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:39:54'),
(167, 38, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000038 has been created.', N'in_app', 1, N'2026-07-10 10:40:41'),
(168, 38, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000038 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:40:41'),
(169, 39, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000039 has been created.', N'in_app', 1, N'2026-07-10 10:40:52'),
(170, 39, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000039 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:40:52'),
(171, 40, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000040 has been created.', N'in_app', 1, N'2026-07-10 10:43:29'),
(172, 40, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000040 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:43:29'),
(173, 41, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000041 has been created.', N'in_app', 1, N'2026-07-10 10:47:55'),
(174, 41, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000041 has been assigned to you.', N'in_app', 0, N'2026-07-10 10:47:55'),
(175, 42, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000042 has been created.', N'in_app', 1, N'2026-07-10 12:46:34'),
(176, 42, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000042 has been assigned to you.', N'in_app', 0, N'2026-07-10 12:46:34'),
(177, 42, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000042 status changed to In Progress.', N'in_app', 1, N'2026-07-10 12:47:40'),
(178, 10, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000010 is approaching resolution SLA.', N'in_app', 1, N'2026-07-10 14:00:00'),
(179, 10, N'5', N'SLA_WARNING', N'Ticket HR-2026-000010 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-10 14:00:00'),
(180, 11, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000011 is approaching resolution SLA.', N'in_app', 1, N'2026-07-10 14:00:04'),
(181, 11, N'5', N'SLA_WARNING', N'Ticket HR-2026-000011 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-10 14:00:04'),
(182, 43, N'71005239', N'TICKET_CREATED', N'Ticket HR-2026-000043 has been created.', N'in_app', 0, N'2026-07-11 09:50:58'),
(183, 43, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000043 has been assigned to you.', N'in_app', 0, N'2026-07-11 09:50:58'),
(184, 44, N'71002125', N'TICKET_CREATED', N'Ticket HR-2026-000044 has been created.', N'in_app', 1, N'2026-07-11 11:04:07'),
(185, 44, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000044 has been assigned to you.', N'in_app', 0, N'2026-07-11 11:04:07'),
(186, 34, N'71002125', N'AUTO_CLOSED', N'Ticket HR-2026-000034 has been auto-closed.', N'in_app', 1, N'2026-07-11 12:00:00'),
(187, 34, N'71002125', N'AUTO_CLOSED', N'Ticket HR-2026-000034 has been auto-closed.', N'in_app', 1, N'2026-07-11 12:00:00'),
(188, 19, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000019 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 13:15:00'),
(189, 19, N'5', N'SLA_WARNING', N'Ticket HR-2026-000019 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 13:15:00'),
(190, 19, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000019 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 13:15:00'),
(191, 19, N'5', N'SLA_WARNING', N'Ticket HR-2026-000019 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 13:15:00'),
(192, 22, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000022 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 14:00:00'),
(193, 22, N'5', N'SLA_WARNING', N'Ticket HR-2026-000022 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 14:00:00'),
(194, 22, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000022 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 14:00:00'),
(195, 22, N'5', N'SLA_WARNING', N'Ticket HR-2026-000022 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 14:00:00'),
(196, 26, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000026 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 21:15:00'),
(197, 26, N'5', N'SLA_WARNING', N'Ticket HR-2026-000026 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 21:15:00'),
(198, 28, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000028 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 21:30:00'),
(199, 28, N'5', N'SLA_WARNING', N'Ticket HR-2026-000028 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 21:30:00'),
(200, 28, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000028 is approaching resolution SLA.', N'in_app', 1, N'2026-07-11 21:30:00');
GO
INSERT INTO [dbo].[notifications] ([NotificationID], [TicketID], [EmployeeID], [NotificationType], [NotificationText], [Channel], [IsRead], [SentDate]) VALUES
(201, 28, N'5', N'SLA_WARNING', N'Ticket HR-2026-000028 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-11 21:30:00'),
(202, 43, N'71005239', N'SLA_WARNING', N'Ticket HR-2026-000043 is approaching resolution SLA.', N'in_app', 0, N'2026-07-12 09:00:00'),
(203, 43, N'5', N'SLA_WARNING', N'Ticket HR-2026-000043 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 09:00:00'),
(204, 43, N'71005239', N'SLA_WARNING', N'Ticket HR-2026-000043 is approaching resolution SLA.', N'in_app', 0, N'2026-07-12 09:00:00'),
(205, 43, N'5', N'SLA_WARNING', N'Ticket HR-2026-000043 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 09:00:00'),
(206, 8, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000008 is approaching resolution SLA.', N'in_app', 1, N'2026-07-12 14:00:00'),
(207, 8, N'5', N'SLA_WARNING', N'Ticket HR-2026-000008 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 14:00:00'),
(208, 9, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000009 is approaching resolution SLA.', N'in_app', 1, N'2026-07-12 14:00:00'),
(209, 9, N'5', N'SLA_WARNING', N'Ticket HR-2026-000009 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 14:00:00'),
(210, 14, N'5', N'SLA_WARNING', N'Ticket HR-2026-000014 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 14:00:05'),
(211, 14, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000014 is approaching resolution SLA.', N'in_app', 1, N'2026-07-12 14:00:05'),
(212, 9, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000009 is approaching resolution SLA.', N'in_app', 1, N'2026-07-12 14:00:05'),
(213, 9, N'5', N'SLA_WARNING', N'Ticket HR-2026-000009 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 14:00:05'),
(214, 14, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000014 is approaching resolution SLA.', N'in_app', 1, N'2026-07-12 14:00:10'),
(215, 14, N'5', N'SLA_WARNING', N'Ticket HR-2026-000014 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-12 14:00:10'),
(216, 42, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000042 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 12:00:00'),
(217, 42, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000042 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 12:00:00'),
(218, 42, N'5', N'SLA_WARNING', N'Ticket HR-2026-000042 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 12:00:00'),
(219, 42, N'5', N'SLA_WARNING', N'Ticket HR-2026-000042 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 12:00:00'),
(220, 45, N'71003801', N'TICKET_CREATED', N'Ticket HR-2026-000045 has been created.', N'in_app', 0, N'2026-07-13 12:36:23'),
(221, 45, N'5', N'TICKET_ASSIGNED', N'Ticket HR-2026-000045 has been assigned to you.', N'in_app', 0, N'2026-07-13 12:36:23'),
(222, 23, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000023 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 14:15:00'),
(223, 23, N'5', N'SLA_WARNING', N'Ticket HR-2026-000023 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 14:15:00'),
(224, 23, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000023 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 14:15:00'),
(225, 23, N'5', N'SLA_WARNING', N'Ticket HR-2026-000023 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 14:15:00'),
(226, 31, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000031 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 22:00:00'),
(227, 31, N'5', N'SLA_WARNING', N'Ticket HR-2026-000031 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 22:00:00'),
(228, 32, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000032 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 22:15:00'),
(229, 32, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000032 is approaching resolution SLA.', N'in_app', 1, N'2026-07-13 22:15:00'),
(230, 32, N'5', N'SLA_WARNING', N'Ticket HR-2026-000032 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 22:15:00'),
(231, 32, N'5', N'SLA_WARNING', N'Ticket HR-2026-000032 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-13 22:15:00'),
(232, 35, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000035 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:00'),
(233, 35, N'5', N'SLA_WARNING', N'Ticket HR-2026-000035 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:00'),
(234, 36, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000036 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:04'),
(235, 36, N'5', N'SLA_WARNING', N'Ticket HR-2026-000036 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:04'),
(236, 37, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000037 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:07'),
(237, 37, N'5', N'SLA_WARNING', N'Ticket HR-2026-000037 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:07'),
(238, 38, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000038 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:12'),
(239, 38, N'5', N'SLA_WARNING', N'Ticket HR-2026-000038 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:12'),
(240, 39, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000039 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:15'),
(241, 39, N'5', N'SLA_WARNING', N'Ticket HR-2026-000039 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:15'),
(242, 40, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000040 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 09:45:19'),
(243, 40, N'5', N'SLA_WARNING', N'Ticket HR-2026-000040 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 09:45:19'),
(244, 41, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000041 is approaching resolution SLA.', N'in_app', 1, N'2026-07-15 10:00:00'),
(245, 41, N'5', N'SLA_WARNING', N'Ticket HR-2026-000041 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-15 10:00:00'),
(246, 44, N'71002125', N'SLA_WARNING', N'Ticket HR-2026-000044 is approaching resolution SLA.', N'in_app', 1, N'2026-07-16 10:15:00'),
(247, 44, N'5', N'SLA_WARNING', N'Ticket HR-2026-000044 is approaching resolution SLA. Please take immediate action.', N'in_app', 0, N'2026-07-16 10:15:00'),
(248, 42, N'71002125', N'STATUS_CHANGED', N'Ticket HR-2026-000042 status changed to Resolved.', N'in_app', 0, N'2026-07-17 16:13:33');
GO
SET IDENTITY_INSERT [dbo].[notifications] OFF;
GO

-- ---------- auditlog (250 rows) ----------
SET IDENTITY_INSERT [dbo].[auditlog] ON;
GO
INSERT INTO [dbo].[auditlog] ([AuditID], [UserID], [ActionPerformed], [TableName], [RecordID], [Details], [ActionDate]) VALUES
(1, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 10:15:24'),
(2, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 10:16:13'),
(3, N'SADMIN01', N'User Upserted', N'Employees', NULL, N'{"employeeId": "123456789"}', N'2026-07-07 10:23:42'),
(4, N'123456789', N'Password Reset', N'Employees', NULL, N'{"method": "forgot-password"}', N'2026-07-07 10:38:49'),
(5, N'123456789', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 10:38:58'),
(6, N'123456789', N'User Upserted', N'Employees', NULL, N'{"employeeId": "1234"}', N'2026-07-07 10:40:52'),
(7, N'1234', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 10:43:13'),
(8, N'1234', N'User Upserted', N'Employees', NULL, N'{"employeeId": "123456"}', N'2026-07-07 10:44:04'),
(9, N'1234', N'User Upserted', N'Employees', NULL, N'{"employeeId": "123456"}', N'2026-07-07 10:45:05'),
(10, N'123456', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 10:48:11'),
(11, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 10:54:42'),
(12, N'SADMIN01', N'User Permanently Deleted', N'Employees', NULL, N'{"employeeId": "123456"}', N'2026-07-07 10:54:55'),
(13, N'SADMIN01', N'User Permanently Deleted', N'Employees', NULL, N'{"employeeId": "1234"}', N'2026-07-07 10:54:59'),
(14, N'SADMIN01', N'User Permanently Deleted', N'Employees', NULL, N'{"employeeId": "123456789"}', N'2026-07-07 10:55:02'),
(15, N'SADMIN01', N'User Upserted', N'Employees', NULL, N'{"employeeId": "1"}', N'2026-07-07 11:00:22'),
(16, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:00:51'),
(17, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:08:35'),
(18, N'1', N'User Upserted', N'Employees', NULL, N'{"employeeId": "2"}', N'2026-07-07 11:09:32'),
(19, N'1', N'User Upserted', N'Employees', NULL, N'{"employeeId": "3"}', N'2026-07-07 11:10:39'),
(20, N'1', N'User Upserted', N'Employees', NULL, N'{"employeeId": "5"}', N'2026-07-07 11:12:04'),
(21, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:16:12'),
(22, N'SADMIN01', N'User Upserted', N'Employees', NULL, N'{"employeeId": "1"}', N'2026-07-07 11:16:37'),
(23, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:20:01'),
(24, N'1', N'User Upserted', N'Employees', NULL, N'{"employeeId": "4"}', N'2026-07-07 11:21:07'),
(25, N'1', N'User Upserted', N'Employees', NULL, N'{"employeeId": "6"}', N'2026-07-07 11:22:13'),
(26, N'2', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:23:04'),
(27, N'2', N'User Upserted', N'Employees', NULL, N'{"employeeId": "7"}', N'2026-07-07 11:23:56'),
(28, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 11:37:40'),
(29, N'71002125', N'Ticket Created', N'Tickets', 1, N'{"ticketNumber": "HR-2026-000001"}', N'2026-07-07 11:38:16'),
(30, N'71002125', N'Attachment Uploaded', N'TicketAttachments', 1, N'{"file": "hr-ticket-report (1).pdf"}', N'2026-07-07 11:38:20'),
(31, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:40:30'),
(32, N'5', N'Ticket Status Updated', N'Tickets', 1, N'{"to": "In Progress", "from": "Assigned"}', N'2026-07-07 11:42:25'),
(33, N'5', N'Ticket Status Updated', N'Tickets', 1, N'{"to": "On Hold", "from": "In Progress"}', N'2026-07-07 11:44:15'),
(34, N'5', N'Ticket Status Updated', N'Tickets', 1, N'{"to": "Resolved", "from": "On Hold"}', N'2026-07-07 11:45:14'),
(35, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 11:45:32'),
(36, N'71002125', N'Ticket Reopened', N'Tickets', 1, N'{}', N'2026-07-07 11:46:41'),
(37, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:49:12'),
(38, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 11:57:18'),
(39, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:57:52'),
(40, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 11:58:20'),
(41, N'71002125', N'Ticket Created', N'Tickets', 2, N'{"ticketNumber": "HR-2026-000002"}', N'2026-07-07 11:58:40'),
(42, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 11:58:58'),
(43, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 12:00:53'),
(44, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 12:10:35'),
(45, N'71002125', N'Ticket Created', N'Tickets', 3, N'{"ticketNumber": "HR-2026-000003"}', N'2026-07-07 12:11:01'),
(46, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 12:14:23'),
(47, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 12:46:42'),
(48, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 12:57:49'),
(49, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 13:02:15'),
(50, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 14:15:44'),
(51, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 14:18:47'),
(52, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 14:22:19'),
(53, N'SYSTEM', N'SLA breached', N'Tickets', 3, N'{"ticketNumber": "HR-2026-000003"}', N'2026-07-07 14:30:07'),
(54, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 14:46:38'),
(55, N'71002125', N'Ticket Created', N'Tickets', 4, N'{"ticketNumber": "HR-2026-000004"}', N'2026-07-07 14:47:19'),
(56, N'71002125', N'Ticket Created', N'Tickets', 5, N'{"ticketNumber": "HR-2026-000005"}', N'2026-07-07 14:47:27'),
(57, N'71002125', N'Ticket Created', N'Tickets', 6, N'{"ticketNumber": "HR-2026-000006"}', N'2026-07-07 14:48:09'),
(58, N'71002125', N'Ticket Created', N'Tickets', 7, N'{"ticketNumber": "HR-2026-000007"}', N'2026-07-07 14:48:41'),
(59, N'71002125', N'Ticket Created', N'Tickets', 8, N'{"ticketNumber": "HR-2026-000008"}', N'2026-07-07 14:49:27'),
(60, N'71002125', N'Ticket Created', N'Tickets', 9, N'{"ticketNumber": "HR-2026-000009"}', N'2026-07-07 14:49:56'),
(61, N'71002125', N'Ticket Created', N'Tickets', 10, N'{"ticketNumber": "HR-2026-000010"}', N'2026-07-07 14:50:21'),
(62, N'71002125', N'Ticket Created', N'Tickets', 11, N'{"ticketNumber": "HR-2026-000011"}', N'2026-07-07 14:50:26'),
(63, N'71002125', N'Ticket Created', N'Tickets', 12, N'{"ticketNumber": "HR-2026-000012"}', N'2026-07-07 14:50:57'),
(64, N'71002125', N'Ticket Created', N'Tickets', 13, N'{"ticketNumber": "HR-2026-000013"}', N'2026-07-07 14:51:02'),
(65, N'71002125', N'Ticket Created', N'Tickets', 14, N'{"ticketNumber": "HR-2026-000014"}', N'2026-07-07 14:51:35'),
(66, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 15:17:39'),
(67, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 22:58:12'),
(68, N'SYSTEM', N'SLA breached', N'Tickets', 6, N'{"ticketNumber": "HR-2026-000006"}', N'2026-07-07 23:00:00'),
(69, N'SYSTEM', N'SLA breached', N'Tickets', 6, N'{"ticketNumber": "HR-2026-000006"}', N'2026-07-07 23:00:00'),
(70, N'SYSTEM', N'SLA breached', N'Tickets', 1, N'{"ticketNumber": "HR-2026-000001"}', N'2026-07-07 23:00:05'),
(71, N'SYSTEM', N'SLA breached', N'Tickets', 1, N'{"ticketNumber": "HR-2026-000001"}', N'2026-07-07 23:00:06'),
(72, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-07 23:24:06'),
(73, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-07 23:36:28'),
(74, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 00:13:54'),
(75, N'71002125', N'Ticket Created', N'Tickets', 15, N'{"ticketNumber": "HR-2026-000015"}', N'2026-07-08 00:14:24'),
(76, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 00:20:50'),
(77, N'71002125', N'Ticket Created', N'Tickets', 16, N'{"ticketNumber": "HR-2026-000016"}', N'2026-07-08 00:21:07'),
(78, N'SYSTEM', N'SLA breached', N'Tickets', 16, N'{"ticketNumber": "HR-2026-000016"}', N'2026-07-08 09:15:07'),
(79, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 09:43:26'),
(80, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 09:44:42'),
(81, N'71002125', N'Ticket Created', N'Tickets', 17, N'{"ticketNumber": "HR-2026-000017"}', N'2026-07-08 09:45:05'),
(82, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 10:00:03'),
(83, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 10:23:53'),
(84, N'71002125', N'Ticket Created', N'Tickets', 18, N'{"ticketNumber": "HR-2026-000018"}', N'2026-07-08 10:24:24'),
(85, N'71002125', N'Attachment Uploaded', N'TicketAttachments', 18, N'{"file": "hr-ticket-report.pdf"}', N'2026-07-08 10:24:33'),
(86, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 11:37:49'),
(87, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 11:38:27'),
(88, N'2', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 11:39:20'),
(89, N'SYSTEM', N'SLA breached', N'Tickets', 18, N'{"ticketNumber": "HR-2026-000018"}', N'2026-07-08 12:45:00'),
(90, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 13:39:31'),
(91, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 13:51:53'),
(92, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 13:57:22'),
(93, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 14:12:01'),
(94, N'71002125', N'Ticket Created', N'Tickets', 19, N'{"ticketNumber": "HR-2026-000019"}', N'2026-07-08 14:12:39'),
(95, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 14:33:20'),
(96, N'71002125', N'Ticket Created', N'Tickets', 20, N'{"ticketNumber": "HR-2026-000020"}', N'2026-07-08 14:33:41'),
(97, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 14:44:15'),
(98, N'71002125', N'Ticket Created', N'Tickets', 21, N'{"ticketNumber": "HR-2026-000021"}', N'2026-07-08 14:46:12'),
(99, N'71002125', N'Ticket Created', N'Tickets', 22, N'{"ticketNumber": "HR-2026-000022"}', N'2026-07-08 14:51:45'),
(100, N'SYSTEM', N'SLA breached', N'Tickets', 4, N'{"ticketNumber": "HR-2026-000004"}', N'2026-07-08 15:00:00'),
(101, N'SYSTEM', N'SLA breached', N'Tickets', 4, N'{"ticketNumber": "HR-2026-000004"}', N'2026-07-08 15:00:00'),
(102, N'SYSTEM', N'SLA breached', N'Tickets', 5, N'{"ticketNumber": "HR-2026-000005"}', N'2026-07-08 15:00:00'),
(103, N'SYSTEM', N'SLA breached', N'Tickets', 7, N'{"ticketNumber": "HR-2026-000007"}', N'2026-07-08 15:00:00'),
(104, N'SYSTEM', N'SLA breached', N'Tickets', 5, N'{"ticketNumber": "HR-2026-000005"}', N'2026-07-08 15:00:00'),
(105, N'SYSTEM', N'SLA breached', N'Tickets', 12, N'{"ticketNumber": "HR-2026-000012"}', N'2026-07-08 15:00:00'),
(106, N'SYSTEM', N'SLA breached', N'Tickets', 7, N'{"ticketNumber": "HR-2026-000007"}', N'2026-07-08 15:00:00'),
(107, N'SYSTEM', N'SLA breached', N'Tickets', 13, N'{"ticketNumber": "HR-2026-000013"}', N'2026-07-08 15:00:00'),
(108, N'SYSTEM', N'SLA breached', N'Tickets', 12, N'{"ticketNumber": "HR-2026-000012"}', N'2026-07-08 15:00:00'),
(109, N'SYSTEM', N'SLA breached', N'Tickets', 13, N'{"ticketNumber": "HR-2026-000013"}', N'2026-07-08 15:00:00'),
(110, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 15:01:48'),
(111, N'71002125', N'Ticket Created', N'Tickets', 23, N'{"ticketNumber": "HR-2026-000023"}', N'2026-07-08 15:02:12'),
(112, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 15:07:31'),
(113, N'71002761', N'Ticket Created', N'Tickets', 24, N'{"ticketNumber": "HR-2026-000024"}', N'2026-07-08 15:07:51'),
(114, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 15:17:06'),
(115, N'71002125', N'Ticket Created', N'Tickets', 25, N'{"ticketNumber": "HR-2026-000025"}', N'2026-07-08 15:17:25'),
(116, N'SYSTEM', N'SLA breached', N'Tickets', 24, N'{"ticketNumber": "HR-2026-000024"}', N'2026-07-08 17:15:00'),
(117, N'SYSTEM', N'SLA breached', N'Tickets', 25, N'{"ticketNumber": "HR-2026-000025"}', N'2026-07-08 17:30:00'),
(118, N'SYSTEM', N'SLA breached', N'Tickets', 25, N'{"ticketNumber": "HR-2026-000025"}', N'2026-07-08 17:30:00'),
(119, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 21:56:53'),
(120, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-08 21:57:24'),
(121, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 22:04:23'),
(122, N'71002125', N'Ticket Created', N'Tickets', 26, N'{"ticketNumber": "HR-2026-000026"}', N'2026-07-08 22:04:46'),
(123, N'71002125', N'Ticket Created', N'Tickets', 27, N'{"ticketNumber": "HR-2026-000027"}', N'2026-07-08 22:20:42'),
(124, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 22:24:33'),
(125, N'71002125', N'Ticket Created', N'Tickets', 28, N'{"ticketNumber": "HR-2026-000028"}', N'2026-07-08 22:24:57'),
(126, N'71002125', N'Ticket Created', N'Tickets', 29, N'{"ticketNumber": "HR-2026-000029"}', N'2026-07-08 22:40:05'),
(127, N'71002125', N'Ticket Created', N'Tickets', 30, N'{"ticketNumber": "HR-2026-000030"}', N'2026-07-08 22:45:59'),
(128, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 22:52:59'),
(129, N'71002125', N'Ticket Created', N'Tickets', 31, N'{"ticketNumber": "HR-2026-000031"}', N'2026-07-08 22:53:13'),
(130, N'71002125', N'Ticket Created', N'Tickets', 32, N'{"ticketNumber": "HR-2026-000032"}', N'2026-07-08 23:01:37'),
(131, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-08 23:31:07'),
(132, N'71002125', N'Ticket Created', N'Tickets', 33, N'{"ticketNumber": "HR-2026-000033"}', N'2026-07-08 23:31:50'),
(133, N'SYSTEM', N'SLA breached', N'Tickets', 15, N'{"ticketNumber": "HR-2026-000015"}', N'2026-07-09 00:15:00'),
(134, N'SYSTEM', N'SLA breached', N'Tickets', 27, N'{"ticketNumber": "HR-2026-000027"}', N'2026-07-09 00:30:22'),
(135, N'SYSTEM', N'SLA breached', N'Tickets', 29, N'{"ticketNumber": "HR-2026-000029"}', N'2026-07-09 00:45:00'),
(136, N'SYSTEM', N'SLA breached', N'Tickets', 30, N'{"ticketNumber": "HR-2026-000030"}', N'2026-07-09 01:00:00'),
(137, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-09 08:20:11'),
(138, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-09 09:29:11'),
(139, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-09 09:44:09'),
(140, N'SYSTEM', N'SLA breached', N'Tickets', 17, N'{"ticketNumber": "HR-2026-000017"}', N'2026-07-09 10:00:00'),
(141, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-09 10:21:28'),
(142, N'71002125', N'Ticket Created', N'Tickets', 34, N'{"ticketNumber": "HR-2026-000034"}', N'2026-07-09 10:21:50'),
(143, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-09 10:24:32'),
(144, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-09 10:59:09'),
(145, N'5', N'Ticket Status Updated', N'Tickets', 34, N'{"to": "Resolved", "from": "Assigned"}', N'2026-07-09 10:59:35'),
(146, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-09 14:17:46'),
(147, N'SYSTEM', N'SLA breached', N'Tickets', 20, N'{"ticketNumber": "HR-2026-000020"}', N'2026-07-09 14:45:00'),
(148, N'SYSTEM', N'SLA breached', N'Tickets', 21, N'{"ticketNumber": "HR-2026-000021"}', N'2026-07-09 15:00:00'),
(149, N'SYSTEM', N'SLA breached', N'Tickets', 33, N'{"ticketNumber": "HR-2026-000033"}', N'2026-07-09 23:45:00'),
(150, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-10 10:37:36'),
(151, N'71002125', N'Ticket Created', N'Tickets', 35, N'{"ticketNumber": "HR-2026-000035"}', N'2026-07-10 10:38:16'),
(152, N'71002125', N'Ticket Created', N'Tickets', 36, N'{"ticketNumber": "HR-2026-000036"}', N'2026-07-10 10:38:28'),
(153, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-10 10:39:19'),
(154, N'71002125', N'Ticket Created', N'Tickets', 37, N'{"ticketNumber": "HR-2026-000037"}', N'2026-07-10 10:39:54'),
(155, N'71002125', N'Ticket Created', N'Tickets', 38, N'{"ticketNumber": "HR-2026-000038"}', N'2026-07-10 10:40:41'),
(156, N'71002125', N'Ticket Created', N'Tickets', 39, N'{"ticketNumber": "HR-2026-000039"}', N'2026-07-10 10:40:52'),
(157, N'71002125', N'Ticket Created', N'Tickets', 40, N'{"ticketNumber": "HR-2026-000040"}', N'2026-07-10 10:43:29'),
(158, N'71002125', N'Ticket Created', N'Tickets', 41, N'{"ticketNumber": "HR-2026-000041"}', N'2026-07-10 10:47:55'),
(159, N'71002125', N'Attachment Uploaded', N'TicketAttachments', 41, N'{"file": "hr-ticket-report.pdf"}', N'2026-07-10 10:47:59'),
(160, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-10 10:48:22'),
(161, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-10 12:23:33'),
(162, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-10 12:46:03'),
(163, N'71002125', N'Ticket Created', N'Tickets', 42, N'{"ticketNumber": "HR-2026-000042"}', N'2026-07-10 12:46:34'),
(164, N'71002125', N'Attachment Uploaded', N'TicketAttachments', 42, N'{"file": "hr-ticket-report (2).pdf"}', N'2026-07-10 12:46:39'),
(165, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-10 12:47:16'),
(166, N'5', N'Ticket Status Updated', N'Tickets', 42, N'{"to": "In Progress", "from": "Assigned"}', N'2026-07-10 12:47:40'),
(167, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-10 12:48:04'),
(168, N'SYSTEM', N'SLA breached', N'Tickets', 10, N'{"ticketNumber": "HR-2026-000010"}', N'2026-07-10 15:00:00'),
(169, N'SYSTEM', N'SLA breached', N'Tickets', 11, N'{"ticketNumber": "HR-2026-000011"}', N'2026-07-10 15:00:00'),
(170, N'71005239', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-11 09:48:31'),
(171, N'71005239', N'Ticket Created', N'Tickets', 43, N'{"ticketNumber": "HR-2026-000043"}', N'2026-07-11 09:50:58'),
(172, N'NEW_HREXEC01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:00:29'),
(173, N'NEW_HRMGR01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:00:29'),
(174, N'NEW_HRHEAD01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:00:30'),
(175, N'NEW_SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:00:30'),
(176, N'NEW_HREXEC01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:08:23'),
(177, N'NEW_HREXEC01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:10:17'),
(178, N'NEW_SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 10:11:59'),
(179, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-11 10:56:20'),
(180, N'71002125', N'Ticket Created', N'Tickets', 44, N'{"ticketNumber": "HR-2026-000044"}', N'2026-07-11 11:04:07'),
(181, N'71002125', N'Attachment Uploaded', N'TicketAttachments', 44, N'{"file": "hr-ticket-report (2).pdf"}', N'2026-07-11 11:04:11'),
(182, N'1', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 11:06:37'),
(183, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-11 14:02:19'),
(184, N'SYSTEM', N'SLA breached', N'Tickets', 19, N'{"ticketNumber": "HR-2026-000019"}', N'2026-07-11 14:15:00'),
(185, N'SYSTEM', N'SLA breached', N'Tickets', 19, N'{"ticketNumber": "HR-2026-000019"}', N'2026-07-11 14:15:00'),
(186, N'SADMIN01', N'User Upserted', N'Employees', NULL, N'{"employeeId": "2002529"}', N'2026-07-11 14:50:16'),
(187, N'SYSTEM', N'SLA breached', N'Tickets', 22, N'{"ticketNumber": "HR-2026-000022"}', N'2026-07-11 15:00:00'),
(188, N'SYSTEM', N'SLA breached', N'Tickets', 26, N'{"ticketNumber": "HR-2026-000026"}', N'2026-07-11 22:15:00'),
(189, N'SYSTEM', N'SLA breached', N'Tickets', 26, N'{"ticketNumber": "HR-2026-000026"}', N'2026-07-11 22:15:00'),
(190, N'SYSTEM', N'SLA breached', N'Tickets', 28, N'{"ticketNumber": "HR-2026-000028"}', N'2026-07-11 22:30:00'),
(191, N'SYSTEM', N'SLA breached', N'Tickets', 28, N'{"ticketNumber": "HR-2026-000028"}', N'2026-07-11 22:30:00'),
(192, N'SYSTEM', N'SLA breached', N'Tickets', 43, N'{"ticketNumber": "HR-2026-000043"}', N'2026-07-12 10:00:00'),
(193, N'SYSTEM', N'SLA breached', N'Tickets', 43, N'{"ticketNumber": "HR-2026-000043"}', N'2026-07-12 10:00:00'),
(194, N'SYSTEM', N'SLA breached', N'Tickets', 8, N'{"ticketNumber": "HR-2026-000008"}', N'2026-07-12 15:00:00'),
(195, N'SYSTEM', N'SLA breached', N'Tickets', 9, N'{"ticketNumber": "HR-2026-000009"}', N'2026-07-12 15:00:00'),
(196, N'SYSTEM', N'SLA breached', N'Tickets', 14, N'{"ticketNumber": "HR-2026-000014"}', N'2026-07-12 15:00:00'),
(197, N'SYSTEM', N'SLA breached', N'Tickets', 9, N'{"ticketNumber": "HR-2026-000009"}', N'2026-07-12 15:00:00'),
(198, N'SYSTEM', N'SLA breached', N'Tickets', 14, N'{"ticketNumber": "HR-2026-000014"}', N'2026-07-12 15:00:00'),
(199, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-13 10:18:25'),
(200, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-13 10:28:59');
GO
INSERT INTO [dbo].[auditlog] ([AuditID], [UserID], [ActionPerformed], [TableName], [RecordID], [Details], [ActionDate]) VALUES
(201, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-13 10:31:47'),
(202, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-13 11:09:42'),
(203, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-13 11:11:08'),
(204, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 11:48:48'),
(205, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:06:36'),
(206, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:06:44'),
(207, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:11:26'),
(208, N'71003801', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:27:47'),
(209, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:31:52'),
(210, N'71003801', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:34:44'),
(211, N'71003801', N'Ticket Created', N'Tickets', 45, N'{"ticketNumber": "HR-2026-000045"}', N'2026-07-13 12:36:23'),
(212, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 12:45:44'),
(213, N'SYSTEM', N'SLA breached', N'Tickets', 42, N'{"ticketNumber": "HR-2026-000042"}', N'2026-07-13 13:00:00'),
(214, N'71005839', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 14:12:03'),
(215, N'71005839', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 14:12:21'),
(216, N'71002761', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 14:20:33'),
(217, N'71006137', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 14:33:47'),
(218, N'SYSTEM', N'SLA breached', N'Tickets', 23, N'{"ticketNumber": "HR-2026-000023"}', N'2026-07-13 15:15:00'),
(219, N'71003801', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 15:25:43'),
(220, N'71007595', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-13 16:23:07'),
(221, N'SYSTEM', N'SLA breached', N'Tickets', 31, N'{"ticketNumber": "HR-2026-000031"}', N'2026-07-13 23:00:00'),
(222, N'SYSTEM', N'SLA breached', N'Tickets', 31, N'{"ticketNumber": "HR-2026-000031"}', N'2026-07-13 23:00:00'),
(223, N'SYSTEM', N'SLA breached', N'Tickets', 32, N'{"ticketNumber": "HR-2026-000032"}', N'2026-07-13 23:15:00'),
(224, N'SYSTEM', N'SLA breached', N'Tickets', 32, N'{"ticketNumber": "HR-2026-000032"}', N'2026-07-13 23:15:00'),
(225, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-14 09:06:41'),
(226, N'2002180', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-14 09:39:58'),
(227, N'2002521', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-14 10:18:21'),
(228, N'2002521', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-14 10:18:49'),
(229, N'71003801', N'User Logged In', N'Employees', NULL, N'{"method": "portal-sso"}', N'2026-07-14 15:10:53'),
(230, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-15 09:17:59'),
(231, N'SYSTEM', N'SLA breached', N'Tickets', 35, N'{"ticketNumber": "HR-2026-000035"}', N'2026-07-15 10:45:00'),
(232, N'SYSTEM', N'SLA breached', N'Tickets', 36, N'{"ticketNumber": "HR-2026-000036"}', N'2026-07-15 10:45:00'),
(233, N'SYSTEM', N'SLA breached', N'Tickets', 37, N'{"ticketNumber": "HR-2026-000037"}', N'2026-07-15 10:45:00'),
(234, N'SYSTEM', N'SLA breached', N'Tickets', 38, N'{"ticketNumber": "HR-2026-000038"}', N'2026-07-15 10:45:00'),
(235, N'SYSTEM', N'SLA breached', N'Tickets', 39, N'{"ticketNumber": "HR-2026-000039"}', N'2026-07-15 10:45:00'),
(236, N'SYSTEM', N'SLA breached', N'Tickets', 40, N'{"ticketNumber": "HR-2026-000040"}', N'2026-07-15 10:45:00'),
(237, N'SYSTEM', N'SLA breached', N'Tickets', 41, N'{"ticketNumber": "HR-2026-000041"}', N'2026-07-15 11:00:00'),
(238, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-16 09:24:30'),
(239, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-16 09:59:26'),
(240, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-16 10:26:00'),
(241, N'SYSTEM', N'SLA breached', N'Tickets', 44, N'{"ticketNumber": "HR-2026-000044"}', N'2026-07-16 15:15:00'),
(242, N'SYSTEM', N'SLA breached', N'Tickets', 45, N'{"ticketNumber": "HR-2026-000045"}', N'2026-07-16 15:15:00'),
(243, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-17 10:49:58'),
(244, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-17 11:32:45'),
(245, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-17 14:18:18'),
(246, N'71002125', N'User Logged In', N'Employees', NULL, N'{"method": "sso"}', N'2026-07-17 16:12:59'),
(247, N'5', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-17 16:13:17'),
(248, N'5', N'Ticket Status Updated', N'Tickets', 42, N'{"to": "Resolved", "from": "In Progress"}', N'2026-07-17 16:13:33'),
(249, N'2002529', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-18 09:10:28'),
(250, N'SADMIN01', N'User Logged In', N'Employees', NULL, N'{"method": "local"}', N'2026-07-18 09:16:09');
GO
SET IDENTITY_INSERT [dbo].[auditlog] OFF;
GO

-- ---------- faq (5 rows) ----------
SET IDENTITY_INSERT [dbo].[faq] ON;
GO
INSERT INTO [dbo].[faq] ([FAQID], [CategoryID], [Question], [Answer], [IsActive]) VALUES
(1, 1, N'When is salary credited?', N'Salary is generally credited on the last working day of every month.', 1),
(2, 2, N'How do I apply for leave?', N'Leave can be applied through the Employee Self Service portal.', 1),
(3, 5, N'How do I claim medical reimbursement?', N'Submit the reimbursement form along with supporting bills to HR.', 1),
(4, 6, N'Where can I access LMS?', N'LMS can be accessed using your company credentials.', 1),
(5, 8, N'How can I update my bank details?', N'Submit a bank update request with cancelled cheque to HR.', 1);
GO
SET IDENTITY_INSERT [dbo].[faq] OFF;
GO

-- ---------- systemconfig (2 rows) ----------
INSERT INTO [dbo].[systemconfig] ([ConfigKey], [ConfigValue], [Description], [UpdatedDate]) VALUES
(N'AUTO_CLOSE_HOURS', N'24', N'Resolved tickets auto-close after this many hours', N'2026-07-06 15:21:39'),
(N'SLA_WARNING_MINUTES', N'60', N'Warn before resolution SLA breach', N'2026-07-06 09:23:32');
GO

-- ---------- workflowassignment (56 rows) ----------
SET IDENTITY_INSERT [dbo].[workflowassignment] ON;
GO
INSERT INTO [dbo].[workflowassignment] ([WorkflowID], [CategoryID], [SubCategoryID], [AssignedRoleID], [AssignedEmployeeID], [EscalationRoleID], [IsApprovalRequired], [IsActive], [EscalationEmployeeID], [EscalationRoleID2], [EscalationEmployeeID2]) VALUES
(1, 1, 6, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(2, 1, 5, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(3, 1, 2, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(4, 1, 3, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(5, 1, 7, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(6, 1, 1, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(7, 1, 4, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(8, 2, 10, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(9, 2, 13, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(10, 2, 12, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(11, 2, 8, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(12, 2, 9, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(13, 2, 15, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(14, 2, 14, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(15, 2, 11, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(16, 2, 16, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(17, 3, 20, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(18, 3, 21, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(19, 3, 17, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(20, 3, 22, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(21, 3, 18, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(22, 3, 19, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(23, 4, 27, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(24, 4, 28, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(25, 4, 24, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(26, 4, 26, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(27, 4, 25, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(28, 4, 23, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(29, 5, 34, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(30, 5, 32, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(31, 5, 36, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(32, 5, 35, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(33, 5, 33, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(34, 5, 31, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(35, 5, 29, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(36, 5, 30, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(37, 6, 39, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(38, 6, 40, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(39, 6, 41, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(40, 6, 37, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(41, 6, 38, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(42, 7, 46, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(43, 7, 43, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(44, 7, 42, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(45, 7, 45, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(46, 7, 44, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(47, 8, 48, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(48, 8, 49, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(49, 8, 50, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(50, 8, 47, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(51, 8, 51, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(52, 9, 56, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(53, 9, 52, 2, N'5', 3, 1, 1, N'2', NULL, NULL),
(54, 9, 53, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(55, 9, 54, 2, NULL, 3, 0, 1, NULL, NULL, NULL),
(56, 9, 55, 2, NULL, 3, 0, 1, NULL, NULL, NULL);
GO
SET IDENTITY_INSERT [dbo].[workflowassignment] OFF;
GO
