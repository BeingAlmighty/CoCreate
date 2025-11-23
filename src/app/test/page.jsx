'use client'

import React, { useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'

export default function Page() {
  const { user, isLoaded } = useUser()
  const [data, setData] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processingStatus, setProcessingStatus] = useState('idle')

  useEffect(() => {
    // Only proceed if Clerk is loaded and user is authenticated
    if (!isLoaded || !user) {
      setLoading(false)
      return
    }

    const processCreatorChannel = async () => {
      try {
        setProcessingStatus('fetching_videos')
        console.log('Starting creator processing for user:', user.id)
        
        // Call the creator workflow API with user ID
        const result = await fetch('/api/creator', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            channelUrl: 'https://www.youtube.com/@CarryMinati',
            userId: user.id // Pass Clerk user ID
          }),
        })
        
        // Check if the response is ok
        if (!result.ok) {
          const errorText = await result.text()
          setError({ status: result.status, message: errorText })
          setLoading(false)
          setProcessingStatus('error')
          return
        }

        // Check if the response is actually JSON
        const contentType = result.headers.get('content-type')
        if (!contentType || !contentType.includes('application/json')) {
          const text = await result.text()
          setError({ message: 'Response is not JSON', details: text })
          setLoading(false)
          setProcessingStatus('error')
          return
        }

        const responseData = await result.json()
        console.log('Creator processing completed:', responseData)
        setData(responseData)
        setProcessingStatus('completed')
        setLoading(false)
      } catch (err) {
        console.error('Error in creator processing:', err)
        setError({ message: err.message })
        setLoading(false)
        setProcessingStatus('error')
      }
    }

    processCreatorChannel()
  }, [isLoaded, user])

  // Show loading while Clerk is initializing
  if (!isLoaded) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">Initializing...</h1>
        <p>Please wait while we load your session.</p>
      </div>
    )
  }

  // Show login prompt if user is not authenticated
  if (!user) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4 text-red-600">Authentication Required</h1>
        <p>Please sign in to test the creator workflow.</p>
        <p className="mt-2 text-sm text-gray-600">Go to <a href="/sign-in" className="text-blue-600 hover:underline">/sign-in</a> to authenticate.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">Processing Creator Channel...</h1>
        <div className="space-y-2">
          <p>User ID: <code className="bg-gray-100 px-2 py-1 rounded">{user.id}</code></p>
          <p>Channel: <strong>CarryMinati</strong></p>
          <p>Status: <span className="capitalize font-semibold text-blue-600">{processingStatus.replace('_', ' ')}</span></p>
          <p className="text-sm text-gray-600">This will fetch 2 videos, generate transcripts, and save to database...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold text-red-600">Error</h1>
        <p className="mt-2">{error.message}</p>
        {error.status && <p>HTTP Status: {error.status}</p>}
        {error.details && (
          <pre className="mt-2 p-2 bg-gray-100 rounded overflow-auto max-h-96">
            {error.details}
          </pre>
        )}
      </div>
    )
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Creator Processing Results</h1>
      
      {/* User Info */}
      <div className="mb-6 p-4 bg-blue-50 rounded-lg">
        <h2 className="font-bold text-lg mb-2">User Information</h2>
        <p><strong>User ID:</strong> <code className="bg-white px-2 py-1 rounded">{user.id}</code></p>
        <p><strong>Email:</strong> {user.emailAddresses[0]?.emailAddress}</p>
        <p><strong>Name:</strong> {user.firstName} {user.lastName}</p>
      </div>

      {/* Processing Summary */}
      {data?.summary && (
        <div className="mb-6 p-4 bg-green-50 rounded-lg">
          <h2 className="font-bold text-lg mb-2 text-green-800">Processing Summary</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><strong>Channel:</strong> {data.summary.channel_name}</div>
            <div><strong>Total Videos Found:</strong> {data.summary.total_videos_found}</div>
            <div><strong>Videos Processed:</strong> {data.summary.videos_processed}</div>
            <div><strong>Transcripts Generated:</strong> {data.summary.transcripts_generated}</div>
            <div><strong>Database Status:</strong> <span className={data.database_status === 'saved' ? 'text-green-600' : 'text-red-600'}>{data.database_status}</span></div>
            <div><strong>Processing Status:</strong> <span className="text-green-600 capitalize">{processingStatus}</span></div>
          </div>
        </div>
      )}
      
      {/* Processed Videos */}
      {data?.videos_processed && data.videos_processed.length > 0 ? (
        <div className="space-y-4">
          <h2 className="font-bold text-lg">Processed Videos</h2>
          {data.videos_processed.map((video, index) => (
            <div key={index} className="border rounded-lg p-4 bg-white shadow-sm">
              <h3 className="font-bold text-lg mb-2">{video.title || 'No title'}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-2">
                <div><strong>Video ID:</strong> {video.video_id || 'N/A'}</div>
                <div><strong>Transcript Status:</strong> <span className="text-green-600">{video.transcript_status}</span></div>
              </div>
              {video.thumbnail && (
                <img src={video.thumbnail} alt={video.title} className="w-32 h-20 object-cover rounded mb-2" />
              )}
              {video.url && (
                <a 
                  href={video.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  Watch Video →
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="font-bold text-lg mb-2">Raw Response Data</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-xs">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}