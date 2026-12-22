#!/usr/bin/env lua
-- Version: @VERSION@

accountPath = arg[1]
exportType = arg[2]

pathSeparator = string.sub(package.config, 1, 1) -- first character of this string (http://www.lua.org/manual/5.2/manual.html#pdf-package.config)
-- remove 'extra' separators from the end of the given path
while (string.sub( accountPath, -1, -1 ) == pathSeparator) do
	accountPath = string.sub( accountPath, 1, -2 )
end
-- append the expected location of the datafile
dataFilePath = {
	accountPath,
	"SavedVariables",
	"MogShare.lua"
}
dataFile = table.concat( dataFilePath, pathSeparator )

function FileExists( name )
	local f = io.open( name, "r" )
	if f then io.close( f ) return true else return false end
end
function DoFile( filename )
	local f = assert( loadfile( filename ) )
	return f()
end
function escapeString(strIn)
	return (strIn:gsub('\\', '\\\\'):gsub('"', '\\"'))
end
function getTier(numSets)
	if numSets >= 25 then
		return "Staple"
	elseif numSets >= 10 then
		return "Common"
	elseif numSets >= 2 then
		return "Uncommon"
	end
	return "Rare"
end
function processData()
	itemData = {}
	-- setData = {}
	for _, mogStruct in pairs( MS_Data ) do
		if not mogStruct.archived then
			rating = mogStruct.eloData.rating
			-- setData[#setData+1] = rating
			for itemName, _ in pairs( mogStruct.itemNames or {} ) do
				itemData[itemName] = itemData[itemName] or {}
				itemData[itemName].numSets = itemData[itemName].numSets and itemData[itemName].numSets + 1 or 1
				itemData[itemName].ratingSum = itemData[itemName].ratingSum and itemData[itemName].ratingSum + rating or rating
				itemData[itemName].minRating = itemData[itemName].minRating and math.min(itemData[itemName].minRating, rating) or rating
				itemData[itemName].maxRating = itemData[itemName].maxRating and math.max(itemData[itemName].maxRating, rating) or rating
			end
		end
	end
	-- table.sort(setData, function(a,b) return a>b end)
	-- topTenCutoff = math.ceil(#setData / 10)
	-- print( topTenCutoff, setData[topTenCutoff] )
end
function ExportCSV()
	tableOut = {"Item,Sets,Popularity Tier,Average Set Rating,Min Rating,Max Rating"}
	for itemName, itemStruct in sorted_pairs( itemData, function(a,b)
				if itemData[a].numSets ~= itemData[b].numSets then
					return itemData[a].numSets > itemData[b].numSets
				end
				return itemData[a].ratingSum / itemData[a].numSets > itemData[b].ratingSum / itemData[b].numSets
			end) do
		itemName = escapeString(itemName)
		popularityTier = getTier(itemStruct.numSets)
		tableOut[#tableOut+1] = string.format( "\"%s\", %i, %s, %0.2f, %0.0f, %0.0f",
				itemName, itemStruct.numSets, popularityTier, itemStruct.ratingSum / itemStruct.numSets, itemStruct.minRating, itemStruct.maxRating )
	end
	return table.concat( tableOut, "\n" )
end
function ExportJSON()
	strOut = "{\"MogShare\": {\n"
		mogsOut = {}
		for setID, mogStruct in sorted_pairs( MS_Data ) do
			if not mogStruct.archived then

				mogStructOut = {}
				mogStructOut[#mogStructOut+1] = string.format("\t\"lastScan\":%i", mogStruct.lastScan)
				mogStructOut[#mogStructOut+1] = string.format("\t\"name\": \"%s\"", mogStruct.name or "")

				mogClassList = {}
				if mogStruct.classList then mogStruct.classList[1] = nil end
				for className, _ in sorted_pairs( mogStruct.classList or {} ) do
					mogClassList[#mogClassList+1] = "\t\t\""..className.."\""
				end
				mogStructOut[#mogStructOut+1] = "\t\"classList\": [\n" .. table.concat( mogClassList, ",\n" ) .. "]"

				mogPlayerList = {}
				for playerInfo, _ in sorted_pairs( mogStruct.playerList or {} ) do
					mogPlayerList[#mogPlayerList+1] = "\t\t\""..playerInfo.."\""
				end
				mogStructOut[#mogStructOut+1] = "\t\"playerList\": [\n"..table.concat( mogPlayerList, ",\n" ).."]"

				mogELOData = {}
				for key, val in sorted_pairs( mogStruct.eloData or {} ) do
					mogELOData[#mogELOData+1] = "\t\t\""..key.."\":" ..val
				end
				mogStructOut[#mogStructOut+1] = "\t\"eloData\": {\n"..table.concat( mogELOData, ",\n" ).."}"

				mogItemList = {}
				for itemName, _ in sorted_pairs( mogStruct.itemNames or {} ) do
					mogItemList[#mogItemList+1] = "\t\t\""..escapeString(itemName).."\""
				end
				mogStructOut[#mogStructOut+1] = "\t\"itemNames\": [\n"..table.concat( mogItemList, ",\n" ).."]"

				mogsOut[#mogsOut+1] = string.format("\"%s\": {\n%s}", escapeString(setID), table.concat( mogStructOut, ",\n" ) )

			end
		end
		strOut = strOut .. table.concat( mogsOut, ",\n")

	strOut = strOut .. "}}"
	return strOut
end
function sorted_pairs( tableIn, sortFunction )
	local keys = {}
	for k in pairs( tableIn ) do table.insert( keys, k ) end
	table.sort( keys, sortFunction )
	local lcv = 0
	local iter = function()
		lcv = lcv + 1
		if keys[lcv] == nil then return nil
		else return keys[lcv], tableIn[keys[lcv]]
		end
	end
	return iter
end

functionList = {
	["csv"] = ExportCSV,
	["json"] = ExportJSON,
}

func = functionList[string.lower( exportType )]

if dataFile and FileExists( dataFile ) and exportType and func then
	DoFile( dataFile )
	processData()
	strOut = func()
	print( strOut )
else
	io.stderr:write( "Something is wrong.  Lets review:\n")
	io.stderr:write( "Data file provided: "..( dataFile and " True" or "False" ).."\n" )
	io.stderr:write( "Data file exists  : "..( FileExists( dataFile ) and " True" or "False" ).."\n" )
	io.stderr:write( "ExportType given  : "..( exportType and " True" or "False" ).."\n" )
	io.stderr:write( "ExportType valid  : "..( func and " True" or "False" ).."\n" )
end


