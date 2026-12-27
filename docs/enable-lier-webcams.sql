-- Kjør i Preppa-databasen på PC-en. Kan kjøres flere ganger.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @channel int = (SELECT Id FROM dbo.Channel WHERE [Key] = 'lier-ski' AND IsEnabled = 1);
IF @channel IS NULL THROW 50001, 'Fant ikke aktiv kanal lier-ski.', 1;
IF (SELECT COUNT(*) FROM dbo.Site WHERE IsPublic = 1 AND HasWebCam = 1
    AND ((Id = 6 AND Name = N'Tverken') OR (Id = 18 AND Name = N'Breilihytta'))) <> 2
    THROW 50002, 'Kontroller navn, publisering og kamerastatus for sted 6 og 18.', 1;

IF NOT EXISTS (SELECT 1 FROM dbo.ChannelSite WITH (UPDLOCK,HOLDLOCK) WHERE ChannelId=@channel AND SiteId=6)
    THROW 50003, 'Forventet eksisterende kanalrad for Tverken.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.ChannelSite WITH (UPDLOCK,HOLDLOCK) WHERE ChannelId=@channel AND SiteId=18)
    INSERT dbo.ChannelSite (ChannelId,SiteId,IsEnabled,DisplayOrder,ShowWeather,ShowWebcam,ShowTrailStatus)
    VALUES (@channel,18,1,50,0,1,0);
UPDATE dbo.ChannelSite SET ShowWebcam=1, IsEnabled=1 WHERE ChannelId=@channel AND SiteId IN (6,18);
COMMIT TRANSACTION;
SELECT SiteId, IsEnabled, ShowWebcam FROM dbo.ChannelSite WHERE ChannelId=@channel AND SiteId IN (6,18);
